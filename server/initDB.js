import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import "dotenv/config";

// XAMPP default MySQL settings: user "root", empty password, port 3306
export const DB_CONFIG = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    port: Number(process.env.DB_PORT) || 3306,
    allowPublicKeyRetrieval: true,
};

export const DB_NAME = process.env.DB_NAME || "clinic_db";

// Small helper: a date N days from today as "YYYY-MM-DD" (keeps seed slots in the future)
function dayFromNow(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
}

// Try connecting a few times — on cloud hosts (Railway) the database may not be
// reachable the instant the app starts, because the private network needs a moment.
async function connectWithRetry(tries = 10, delayMs = 3000) {
    for (let i = 1; i <= tries; i++) {
        try {
            return await mysql.createConnection(DB_CONFIG);
        } catch (err) {
            console.log(`⏳ DB not ready (attempt ${i}/${tries}): ${err.code || err.message}`);
            if (i === tries) throw err;
            await new Promise((r) => setTimeout(r, delayMs));
        }
    }
}

/**
 * Creates the database, all tables, and sample rows (only if users is empty).
 * Safe to run many times: uses IF NOT EXISTS.
 */
export async function initDatabase() {
    // 1) Connect to MySQL server WITHOUT selecting a database
    const conn = await connectWithRetry();

    // 2) Create the database
    await conn.query(
        `CREATE DATABASE IF NOT EXISTS ${DB_NAME}
     CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`
    );
    console.log(`✅ Database "${DB_NAME}" ready`);

    await conn.query(`USE ${DB_NAME}`);

    // 3) Create the tables
    await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      name        VARCHAR(100)  NOT NULL,
      email       VARCHAR(150)  NOT NULL UNIQUE,
      password    VARCHAR(255)  NOT NULL,
      role        ENUM('admin','doctor','patient') NOT NULL DEFAULT 'patient',
      created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
    )
  `);

    await conn.query(`
    CREATE TABLE IF NOT EXISTS doctors (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      user_id     INT NOT NULL UNIQUE,
      specialty   VARCHAR(100) NOT NULL,
      bio         TEXT,
      fee         DECIMAL(8,2) NOT NULL DEFAULT 0.00,
      created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

    await conn.query(`
    CREATE TABLE IF NOT EXISTS availabilities (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      doctor_id   INT  NOT NULL,
      date        DATE NOT NULL,
      start_time  TIME NOT NULL,
      end_time    TIME NOT NULL,
      is_booked   TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP  DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

    await conn.query(`
    CREATE TABLE IF NOT EXISTS appointments (
      id              INT AUTO_INCREMENT PRIMARY KEY,
      availability_id INT NOT NULL UNIQUE,
      patient_id      INT NOT NULL,
      doctor_id       INT NOT NULL,
      reason          VARCHAR(255),
      status          ENUM('pending','confirmed','cancelled','completed') NOT NULL DEFAULT 'pending',
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (availability_id) REFERENCES availabilities(id) ON DELETE CASCADE,
      FOREIGN KEY (patient_id)      REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (doctor_id)       REFERENCES users(id) ON DELETE CASCADE
    )
  `);
    console.log("✅ Tables ready (users, doctors, availabilities, appointments)");

    // 4) Seed sample data only the first time
    const [[{ count }]] = await conn.query("SELECT COUNT(*) AS count FROM users");
    if (count === 0) {
        const adminHash = bcrypt.hashSync("admin123", 10);
        const doctorHash = bcrypt.hashSync("doctor123", 10);

        // admin
        await conn.query(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'admin')",
            ["Admin", "admin@clinic.com", adminHash]
        );

        // one sample doctor (user + profile)
        const [doc] = await conn.query(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'doctor')",
            ["Dr. Sara Khalil", "sara@clinic.com", doctorHash]
        );
        const doctorId = doc.insertId;

        await conn.query(
            "INSERT INTO doctors (user_id, specialty, bio, fee) VALUES (?, ?, ?, ?)",
            [doctorId, "Cardiology", "Consultant cardiologist with 10+ years of experience.", 50]
        );

        // two open availability slots for the sample doctor
        await conn.query(
            "INSERT INTO availabilities (doctor_id, date, start_time, end_time) VALUES ?",
            [[
                [doctorId, dayFromNow(1), "09:00:00", "09:30:00"],
                [doctorId, dayFromNow(2), "14:00:00", "14:30:00"],
            ]]
        );

        console.log("✅ Sample admin + doctor + slots inserted");
        console.log("   admin  → admin@clinic.com / admin123");
        console.log("   doctor → sara@clinic.com  / doctor123");
    }

    await conn.end();
}

// Allows running this file alone:  npm run setup
if (process.argv[1] && process.argv[1].endsWith("initDb.js")) {
    initDatabase()
        .then(() => {
            console.log("🎉 Setup complete. Check phpMyAdmin → clinic_db");
            process.exit(0);
        })
        .catch((err) => {
            console.error("❌ Setup failed. Is MySQL running in XAMPP?\n", err.message);
            process.exit(1);
        });
}