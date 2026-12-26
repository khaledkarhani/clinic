import { useEffect, useState } from "react";
import { getDoctors, createDoctor, deleteDoctor, getAppointments, setAppointmentStatus, cancelAppointment } from "../api";
import StatusBadge from "../components/StatusBadge";

const emptyDoctor = { name: "", email: "", password: "", specialty: "", bio: "", fee: "" };

export default function AdminDashboard() {
    const [doctors, setDoctors] = useState([]);
    const [form, setForm] = useState(emptyDoctor);
    const [appointments, setAppointments] = useState([]);
    const [message, setMessage] = useState("");

    const loadDoctors = async () => setDoctors((await getDoctors()).data);
    const loadAppointments = async () => setAppointments((await getAppointments()).data);

    useEffect(() => {
        loadDoctors();
        loadAppointments();
    }, []);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleCreate = async (e) => {
        e.preventDefault();
        setMessage("");
        try {
            await createDoctor({ ...form, fee: parseFloat(form.fee) || 0 });
            setForm(emptyDoctor);
            await loadDoctors();
            setMessage("✅ Doctor created");
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const handleDeleteDoctor = async (id) => {
        if (!window.confirm("Delete this doctor and all their slots/appointments?")) return;
        try {
            await deleteDoctor(id);
            setDoctors((prev) => prev.filter((d) => d.id !== id));
            await loadAppointments();
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const handleStatus = async (id, status) => {
        try {
            const res = await setAppointmentStatus(id, status);
            setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: res.data.status } : a)));
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const handleCancel = async (id) => {
        if (!window.confirm("Cancel this appointment?")) return;
        try {
            await cancelAppointment(id);
            setAppointments((prev) => prev.filter((a) => a.id !== id));
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    return (
        <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
            {/* Create + list doctors */}
            <section>
                <h2 className="text-2xl font-bold mb-4">Doctors</h2>

                <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-6">
                    <input name="name" placeholder="Full name" value={form.name} onChange={handleChange} required
                        className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required
                        className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    <input name="password" type="password" placeholder="Password (min 6)" value={form.password} onChange={handleChange} required
                        className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    <input name="specialty" placeholder="Specialty" value={form.specialty} onChange={handleChange} required
                        className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    <input name="fee" type="number" step="0.01" min="0" placeholder="Fee" value={form.fee} onChange={handleChange}
                        className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    <input name="bio" placeholder="Short bio" value={form.bio} onChange={handleChange}
                        className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    <button type="submit" className="sm:col-span-2 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 font-semibold hover:opacity-90">
                        Add doctor
                    </button>
                </form>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {doctors.map((d) => (
                        <div key={d.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                            <h3 className="font-semibold text-lg">{d.name}</h3>
                            <p className="text-cyan-400 text-sm">{d.specialty}</p>
                            <p className="text-slate-400 text-sm">{d.email}</p>
                            <p className="text-slate-500 text-sm mt-1">Fee: ${Number(d.fee).toFixed(2)}</p>
                            <button onClick={() => handleDeleteDoctor(d.id)}
                                className="mt-3 text-sm text-red-400 hover:text-red-300">Delete</button>
                        </div>
                    ))}
                </div>
            </section>

            {message && <p className="text-center text-sm text-slate-300">{message}</p>}

            {/* All appointments */}
            <section>
                <h2 className="text-2xl font-bold mb-4">All appointments</h2>
                {appointments.length === 0 ? (
                    <p className="text-slate-500">No appointments in the system.</p>
                ) : (
                    <div className="space-y-3">
                        {appointments.map((a) => (
                            <div key={a.id} className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-5 py-4">
                                <div>
                                    <p className="font-medium">{a.patient_name} <span className="text-slate-500">→</span> {a.doctor_name}</p>
                                    <p className="text-slate-400 text-sm">{a.date} · {a.start_time.slice(0, 5)}–{a.end_time.slice(0, 5)}</p>
                                    {a.reason && <p className="text-slate-500 text-sm mt-1">Reason: {a.reason}</p>}
                                </div>
                                <div className="flex items-center gap-3">
                                    <StatusBadge status={a.status} />
                                    {a.status === "pending" && (
                                        <button onClick={() => handleStatus(a.id, "confirmed")}
                                            className="text-sm text-emerald-400 hover:text-emerald-300">Confirm</button>
                                    )}
                                    {a.status === "confirmed" && (
                                        <button onClick={() => handleStatus(a.id, "completed")}
                                            className="text-sm text-blue-400 hover:text-blue-300">Complete</button>
                                    )}
                                    <button onClick={() => handleCancel(a.id)}
                                        className="text-sm text-red-400 hover:text-red-300">Cancel</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}