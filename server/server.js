import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import "dotenv/config";
import { initDatabase, DB_CONFIG, DB_NAME } from "./initDB.js";

console.log("ENV CHECK → DB_HOST:", process.env.DB_HOST, "| DB_PORT:", process.env.DB_PORT, "| DB_NAME:", process.env.DB_NAME);

const app = express();
app.use(cors());           // allow the React app (port 5173) to call this API
app.use(express.json());   // read JSON bodies

// 1) Create database + tables automatically when the server starts
try {
    await initDatabase();
} catch (err) {
    console.error("❌ DB init failed. Full error:", err);
    process.exit(1);
}

// 2) Connection pool to the new database
const db = mysql.createPool({ ...DB_CONFIG, database: DB_NAME, dateStrings: true });

// The secret used to sign tokens (from .env)
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

// Helper: build a token that carries the user's id + role
function signToken(user) {
    return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
}

// Helper: the safe user object we send back (never the password hash)
function publicUser(u) {
    return { id: u.id, name: u.name, email: u.email, role: u.role };
}

// Health check
app.get("/api", (req, res) => {
    res.json({ message: "Clinic API is running 🚀" });
});

/* ------------------------- AUTH ROUTES ------------------------- */

// SIGNUP -> always creates a "patient" account (doctors are made by admin)
app.post("/api/auth/signup", async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: "Name, email and password are required" });
    }
    if (password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    try {
        const hash = bcrypt.hashSync(password, 10);
        const [result] = await db.query(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'patient')",
            [name, email, hash]
        );
        const user = { id: result.insertId, name, email, role: "patient" };
        res.status(201).json({ token: signToken(user), user });
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "This email is already registered" });
        }
        res.status(500).json({ error: err.message });
    }
});

// LOGIN -> check email + password, return a token
app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
    }

    try {
        const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
        const user = rows[0];

        // Same message whether email or password is wrong (don't leak which)
        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        res.json({ token: signToken(user), user: publicUser(user) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ME -> who am I? (used by the frontend to restore the session)
app.get("/api/auth/me", auth, async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT id, name, email, role FROM users WHERE id = ?",
            [req.user.id]
        );
        if (!rows[0]) return res.status(404).json({ error: "User not found" });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ------------------------- DOCTOR ROUTES ------------------------- */

// LIST all doctors (public) -> patients browse this
app.get("/api/doctors", async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT u.id, u.name, u.email, d.specialty, d.bio, d.fee
       FROM users u
       JOIN doctors d ON d.user_id = u.id
       WHERE u.role = 'doctor'
       ORDER BY u.name`
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET one doctor by id (public)
app.get("/api/doctors/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT u.id, u.name, u.email, d.specialty, d.bio, d.fee
       FROM users u
       JOIN doctors d ON d.user_id = u.id
       WHERE u.id = ? AND u.role = 'doctor'`,
            [req.params.id]
        );
        if (!rows[0]) return res.status(404).json({ error: "Doctor not found" });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// CREATE a doctor (admin only) -> makes the user account + the doctor profile
app.post("/api/doctors", auth, requireRole("admin"), async (req, res) => {
    const { name, email, password, specialty, bio, fee } = req.body;

    if (!name || !email || !password || !specialty) {
        return res.status(400).json({ error: "Name, email, password and specialty are required" });
    }
    if (password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    // Transaction: either BOTH inserts succeed, or neither does (no orphan user)
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const hash = bcrypt.hashSync(password, 10);
        const [u] = await conn.query(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'doctor')",
            [name, email, hash]
        );
        const userId = u.insertId;

        await conn.query(
            "INSERT INTO doctors (user_id, specialty, bio, fee) VALUES (?, ?, ?, ?)",
            [userId, specialty, bio || null, fee || 0]
        );

        await conn.commit();
        res.status(201).json({ id: userId, name, email, role: "doctor", specialty, bio: bio || null, fee: fee || 0 });
    } catch (err) {
        await conn.rollback();
        if (err.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "This email is already registered" });
        }
        res.status(500).json({ error: err.message });
    } finally {
        conn.release();
    }
});

// UPDATE a doctor profile (admin, or the doctor editing their own)
app.put("/api/doctors/:id", auth, async (req, res) => {
    const { id } = req.params;
    const { name, specialty, bio, fee } = req.body;

    // RBAC: admin can edit anyone; a doctor can edit only themselves
    const isOwner = req.user.role === "doctor" && req.user.id === Number(id);
    if (req.user.role !== "admin" && !isOwner) {
        return res.status(403).json({ error: "You don't have permission for this action" });
    }

    if (!name || !specialty) {
        return res.status(400).json({ error: "Name and specialty are required" });
    }

    try {
        await db.query("UPDATE users SET name = ? WHERE id = ? AND role = 'doctor'", [name, id]);
        const [result] = await db.query(
            "UPDATE doctors SET specialty = ?, bio = ?, fee = ? WHERE user_id = ?",
            [specialty, bio || null, fee || 0, id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Doctor not found" });
        }
        const [rows] = await db.query(
            `SELECT u.id, u.name, u.email, d.specialty, d.bio, d.fee
       FROM users u JOIN doctors d ON d.user_id = u.id
       WHERE u.id = ?`,
            [id]
        );
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE a doctor (admin only) -> cascades to their slots + appointments
app.delete("/api/doctors/:id", auth, requireRole("admin"), async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM users WHERE id = ? AND role = 'doctor'",
            [req.params.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Doctor not found" });
        }
        res.json({ message: "Doctor deleted", id: Number(req.params.id) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ------------------------- AVAILABILITY ROUTES ------------------------- */

// LIST a doctor's OPEN upcoming slots (public) -> patients pick from these
app.get("/api/doctors/:id/availabilities", async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, doctor_id, date, start_time, end_time
       FROM availabilities
       WHERE doctor_id = ? AND is_booked = 0 AND date >= CURDATE()
       ORDER BY date, start_time`,
            [req.params.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// LIST my own slots (doctor) -> shows booked + open so the doctor can manage them
app.get("/api/my/availabilities", auth, requireRole("doctor"), async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, doctor_id, date, start_time, end_time, is_booked
       FROM availabilities
       WHERE doctor_id = ?
       ORDER BY date, start_time`,
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// CREATE a slot (doctor for themselves, or admin for a given doctor)
app.post("/api/availabilities", auth, requireRole("doctor", "admin"), async (req, res) => {
    const { date, start_time, end_time } = req.body;
    const doctorId = req.user.role === "admin" ? req.body.doctor_id : req.user.id;

    if (!doctorId || !date || !start_time || !end_time) {
        return res.status(400).json({ error: "doctor_id (admin only), date, start_time and end_time are required" });
    }
    if (end_time <= start_time) {
        return res.status(400).json({ error: "End time must be after start time" });
    }
    if (new Date(`${date}T${start_time}`) < new Date()) {
        return res.status(400).json({ error: "Cannot create a slot in the past" });
    }

    try {
        // prevent overlapping slots for the same doctor on the same date
        const [clash] = await db.query(
            `SELECT id FROM availabilities
       WHERE doctor_id = ? AND date = ? AND start_time < ? AND end_time > ?`,
            [doctorId, date, end_time, start_time]
        );
        if (clash.length > 0) {
            return res.status(409).json({ error: "This overlaps a slot you already have" });
        }

        const [result] = await db.query(
            "INSERT INTO availabilities (doctor_id, date, start_time, end_time) VALUES (?, ?, ?, ?)",
            [doctorId, date, start_time, end_time]
        );
        const [rows] = await db.query("SELECT * FROM availabilities WHERE id = ?", [result.insertId]);
        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE a slot (owner doctor or admin) -> only if it isn't booked
app.delete("/api/availabilities/:id", auth, async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM availabilities WHERE id = ?", [req.params.id]);
        const slot = rows[0];
        if (!slot) return res.status(404).json({ error: "Slot not found" });

        // RBAC: admin, or the doctor who owns this slot
        const isOwner = req.user.role === "doctor" && req.user.id === slot.doctor_id;
        if (req.user.role !== "admin" && !isOwner) {
            return res.status(403).json({ error: "You don't have permission for this action" });
        }

        if (slot.is_booked) {
            return res.status(409).json({ error: "This slot is already booked and can't be deleted" });
        }

        await db.query("DELETE FROM availabilities WHERE id = ?", [req.params.id]);
        res.json({ message: "Slot deleted", id: Number(req.params.id) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ------------------------- APPOINTMENT ROUTES ------------------------- */

// BOOK a slot (patient only) -> creates a pending appointment + marks the slot booked
app.post("/api/appointments", auth, requireRole("patient"), async (req, res) => {
    const { availability_id, reason } = req.body;
    if (!availability_id) {
        return res.status(400).json({ error: "availability_id is required" });
    }

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        // Lock the slot row so two patients can't grab the same one at once
        const [slots] = await conn.query(
            "SELECT * FROM availabilities WHERE id = ? FOR UPDATE",
            [availability_id]
        );
        const slot = slots[0];

        if (!slot) {
            await conn.rollback();
            return res.status(404).json({ error: "Slot not found" });
        }
        if (slot.is_booked) {
            await conn.rollback();
            return res.status(409).json({ error: "This slot is no longer available" });
        }

        const [result] = await conn.query(
            "INSERT INTO appointments (availability_id, patient_id, doctor_id, reason) VALUES (?, ?, ?, ?)",
            [availability_id, req.user.id, slot.doctor_id, reason || null]
        );
        await conn.query("UPDATE availabilities SET is_booked = 1 WHERE id = ?", [availability_id]);

        await conn.commit();
        const [rows] = await db.query("SELECT * FROM appointments WHERE id = ?", [result.insertId]);
        res.status(201).json(rows[0]);
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        conn.release();
    }
});

// LIST appointments -> scoped by role: patient=own, doctor=theirs, admin=all
app.get("/api/appointments", auth, async (req, res) => {
    let sql = `
    SELECT a.id, a.status, a.reason, a.created_at,
           av.date, av.start_time, av.end_time,
           doc.name AS doctor_name,
           pat.name AS patient_name,
           a.doctor_id, a.patient_id
    FROM appointments a
    JOIN availabilities av ON av.id = a.availability_id
    JOIN users doc ON doc.id = a.doctor_id
    JOIN users pat ON pat.id = a.patient_id
  `;
    const params = [];

    if (req.user.role === "patient") {
        sql += " WHERE a.patient_id = ?";
        params.push(req.user.id);
    } else if (req.user.role === "doctor") {
        sql += " WHERE a.doctor_id = ?";
        params.push(req.user.id);
    } // admin: no filter -> sees everything

    sql += " ORDER BY av.date, av.start_time";

    try {
        const [rows] = await db.query(sql, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// UPDATE status (doctor on their own, or admin) -> confirm or complete
app.put("/api/appointments/:id/status", auth, requireRole("doctor", "admin"), async (req, res) => {
    const { status } = req.body;
    const allowed = ["confirmed", "completed"];
    if (!allowed.includes(status)) {
        return res.status(400).json({ error: "Status must be 'confirmed' or 'completed'" });
    }

    try {
        const [rows] = await db.query("SELECT * FROM appointments WHERE id = ?", [req.params.id]);
        const appt = rows[0];
        if (!appt) return res.status(404).json({ error: "Appointment not found" });

        // a doctor can only touch their own appointments
        if (req.user.role === "doctor" && appt.doctor_id !== req.user.id) {
            return res.status(403).json({ error: "You don't have permission for this action" });
        }

        await db.query("UPDATE appointments SET status = ? WHERE id = ?", [status, req.params.id]);
        const [updated] = await db.query("SELECT * FROM appointments WHERE id = ?", [req.params.id]);
        res.json(updated[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// CANCEL (delete) an appointment -> admin, the patient who booked, or the doctor
app.delete("/api/appointments/:id", auth, async (req, res) => {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [rows] = await conn.query("SELECT * FROM appointments WHERE id = ?", [req.params.id]);
        const appt = rows[0];
        if (!appt) {
            await conn.rollback();
            return res.status(404).json({ error: "Appointment not found" });
        }

        const isPatient = req.user.role === "patient" && req.user.id === appt.patient_id;
        const isDoctor = req.user.role === "doctor" && req.user.id === appt.doctor_id;
        if (req.user.role !== "admin" && !isPatient && !isDoctor) {
            await conn.rollback();
            return res.status(403).json({ error: "You don't have permission for this action" });
        }

        // remove the appointment and re-open the slot so it can be booked again
        await conn.query("DELETE FROM appointments WHERE id = ?", [req.params.id]);
        await conn.query("UPDATE availabilities SET is_booked = 0 WHERE id = ?", [appt.availability_id]);

        await conn.commit();
        res.json({ message: "Appointment cancelled", id: Number(req.params.id) });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        conn.release();
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 API running on http://localhost:${PORT}`));

/* ------------------------- MIDDLEWARE ------------------------- */

// auth: require a valid token. Attaches req.user = { id, role }
function auth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) return res.status(401).json({ error: "No token provided" });

    try {
        req.user = jwt.verify(token, JWT_SECRET);   // { id, role }
        next();
    } catch {
        res.status(401).json({ error: "Invalid or expired token" });
    }
}

// requireRole: only let certain roles through. Use after auth.
// Example: app.post("/api/doctors", auth, requireRole("admin"), handler)
function requireRole(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: "You don't have permission for this action" });
        }
        next();
    };
}