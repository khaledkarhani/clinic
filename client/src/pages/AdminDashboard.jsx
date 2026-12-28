import { useEffect, useState } from "react";
import { getDoctors, createDoctor, deleteDoctor, getAppointments, setAppointmentStatus, cancelAppointment } from "../api";
import StatusBadge from "../components/StatusBadge";
import HoldButton from "../components/HoldButton";
import { fmtDate, fmtTime } from "../utils/format";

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
        try {
            await cancelAppointment(id);
            setAppointments((prev) => prev.filter((a) => a.id !== id));
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const inputCls = "px-3 py-2.5 rounded-lg bg-white border border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none transition";
    const confirmBtn = "px-3 py-1.5 rounded-lg text-sm font-medium border border-emerald-300 text-emerald-600 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors cursor-pointer";
    const completeBtn = "px-3 py-1.5 rounded-lg text-sm font-medium border border-blue-300 text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors cursor-pointer";

    return (
        <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
            {/* Create + list doctors */}
            <section>
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Doctors</h2>

                <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2 bg-white border border-slate-200 rounded-2xl p-5 mb-6 shadow-sm">
                    <input name="name" placeholder="Full name" value={form.name} onChange={handleChange} required className={inputCls} />
                    <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required className={inputCls} />
                    <input name="password" type="password" placeholder="Password (min 6)" value={form.password} onChange={handleChange} required className={inputCls} />
                    <input name="specialty" placeholder="Specialty" value={form.specialty} onChange={handleChange} required className={inputCls} />
                    <input name="fee" type="number" step="0.01" min="0" placeholder="Fee" value={form.fee} onChange={handleChange} className={inputCls} />
                    <input name="bio" placeholder="Short bio" value={form.bio} onChange={handleChange} className={inputCls} />
                    <button type="submit" className="sm:col-span-2 py-2.5 rounded-lg font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer">
                        Add doctor
                    </button>
                </form>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {doctors.map((d) => (
                        <div key={d.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                            <h3 className="font-semibold text-lg text-slate-900">{d.name}</h3>
                            <p className="text-teal-700 text-sm">{d.specialty}</p>
                            <p className="text-slate-500 text-sm">{d.email}</p>
                            <p className="text-slate-500 text-sm mt-1">Fee: ${Number(d.fee).toFixed(2)}</p>
                            <div className="mt-3">
                                <HoldButton label="Delete" onConfirm={() => handleDeleteDoctor(d.id)} />
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {message && <p className="text-center text-sm text-slate-600">{message}</p>}

            {/* All appointments */}
            <section>
                <h2 className="text-2xl font-bold text-slate-900 mb-4">All appointments</h2>
                {appointments.length === 0 ? (
                    <p className="text-slate-500">No appointments in the system.</p>
                ) : (
                    <div className="space-y-3">
                        {appointments.map((a) => (
                            <div key={a.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-sm">
                                <div>
                                    <p className="font-medium text-slate-900">{a.patient_name} <span className="text-slate-400">→</span> {a.doctor_name}</p>
                                    <p className="text-slate-500 text-sm">{fmtDate(a.date)} · {fmtTime(a.start_time)}–{fmtTime(a.end_time)}</p>
                                    {a.reason && <p className="text-slate-400 text-sm mt-1">Reason: {a.reason}</p>}
                                </div>
                                <div className="flex items-center gap-3">
                                    <StatusBadge status={a.status} />
                                    {a.status === "pending" && (
                                        <button onClick={() => handleStatus(a.id, "confirmed")} className={confirmBtn}>Confirm</button>
                                    )}
                                    {a.status === "confirmed" && (
                                        <button onClick={() => handleStatus(a.id, "completed")} className={completeBtn}>Complete</button>
                                    )}
                                    <HoldButton label="Cancel" onConfirm={() => handleCancel(a.id)} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}