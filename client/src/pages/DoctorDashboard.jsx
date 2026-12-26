import { useEffect, useState } from "react";
import { getMySlots, createSlot, deleteSlot, getAppointments, setAppointmentStatus, cancelAppointment } from "../api";
import StatusBadge from "../components/StatusBadge";

const emptySlot = { date: "", start_time: "", end_time: "" };

export default function DoctorDashboard() {
    const [slots, setSlots] = useState([]);
    const [form, setForm] = useState(emptySlot);
    const [appointments, setAppointments] = useState([]);
    const [message, setMessage] = useState("");

    const loadSlots = async () => setSlots((await getMySlots()).data);
    const loadAppointments = async () => setAppointments((await getAppointments()).data);

    useEffect(() => {
        loadSlots();
        loadAppointments();
    }, []);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const today = new Date().toLocaleDateString("en-CA"); // "YYYY-MM-DD" in local timezone

    const handleAddSlot = async (e) => {
        e.preventDefault();
        setMessage("");

        // block past date/time before hitting the server
        if (new Date(`${form.date}T${form.start_time}`) < new Date()) {
            setMessage("❌ You can't add a slot in the past");
            return;
        }

        try {
            await createSlot(form);
            setForm(emptySlot);
            await loadSlots();
            setMessage("✅ Slot added");
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const handleDeleteSlot = async (id) => {
        try {
            await deleteSlot(id);
            setSlots((prev) => prev.filter((s) => s.id !== id));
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
            await loadSlots();  // the freed slot becomes open again
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    return (
        <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
            {/* Availability */}
            <section>
                <h2 className="text-2xl font-bold mb-4">My availability</h2>

                <form onSubmit={handleAddSlot} className="flex flex-wrap items-end gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-5">
                    <div>
                        <label className="block text-sm text-slate-300 mb-1">Date</label>
                        <input name="date" type="date" min={today} value={form.date} onChange={handleChange} required
                            className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm text-slate-300 mb-1">Start</label>
                        <input name="start_time" type="time" value={form.start_time} onChange={handleChange} required
                            className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm text-slate-300 mb-1">End</label>
                        <input name="end_time" type="time" value={form.end_time} onChange={handleChange} required
                            className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />
                    </div>
                    <button type="submit" className="px-5 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 font-semibold hover:opacity-90">
                        Add slot
                    </button>
                </form>

                {slots.length === 0 ? (
                    <p className="text-slate-500">No slots yet. Add one above.</p>
                ) : (
                    <div className="flex flex-wrap gap-3">
                        {slots.map((s) => (
                            <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 w-44">
                                <p className="font-medium">{s.date}</p>
                                <p className="text-slate-400 text-sm">{s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}</p>
                                {s.is_booked ? (
                                    <span className="inline-block mt-2 text-xs text-amber-400">Booked</span>
                                ) : (
                                    <button onClick={() => handleDeleteSlot(s.id)}
                                        className="mt-2 text-sm text-red-400 hover:text-red-300">Delete</button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {message && <p className="text-center text-sm text-slate-300">{message}</p>}

            {/* Appointments */}
            <section>
                <h2 className="text-2xl font-bold mb-4">My appointments</h2>
                {appointments.length === 0 ? (
                    <p className="text-slate-500">No appointments booked yet.</p>
                ) : (
                    <div className="space-y-3">
                        {appointments.map((a) => (
                            <div key={a.id} className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-5 py-4">
                                <div>
                                    <p className="font-medium">{a.patient_name}</p>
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