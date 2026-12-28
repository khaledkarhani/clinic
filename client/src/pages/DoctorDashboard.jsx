import { useEffect, useState } from "react";
import { getMySlots, createSlot, deleteSlot, getAppointments, setAppointmentStatus, cancelAppointment } from "../api";
import StatusBadge from "../components/StatusBadge";
import HoldButton from "../components/HoldButton";
import { fmtDate, fmtTime } from "../utils/format";


const emptySlot = { date: "", start_time: "", end_time: "" };

export default function DoctorDashboard() {
    const [slots, setSlots] = useState([]);
    const [form, setForm] = useState(emptySlot);
    const [appointments, setAppointments] = useState([]);
    const [message, setMessage] = useState("");

    const today = new Date().toLocaleDateString("en-CA");

    const loadSlots = async () => setSlots((await getMySlots()).data);
    const loadAppointments = async () => setAppointments((await getAppointments()).data);

    useEffect(() => {
        loadSlots();
        loadAppointments();
    }, []);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleAddSlot = async (e) => {
        e.preventDefault();
        setMessage("");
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
        try {
            await cancelAppointment(id);
            setAppointments((prev) => prev.filter((a) => a.id !== id));
            await loadSlots();
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const inputCls = "px-3 py-2.5 rounded-lg bg-white border border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none transition";
    const confirmBtn = "px-3 py-1.5 rounded-lg text-sm font-medium border border-emerald-300 text-emerald-600 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors cursor-pointer";
    const completeBtn = "px-3 py-1.5 rounded-lg text-sm font-medium border border-blue-300 text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors cursor-pointer";

    return (
        <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
            {/* Availability */}
            <section>
                <h2 className="text-2xl font-bold text-slate-900 mb-4">My availability</h2>

                <form onSubmit={handleAddSlot} className="flex flex-wrap items-end gap-3 bg-white border border-slate-200 rounded-2xl p-5 mb-5 shadow-sm">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                        <input name="date" type="date" min={today} value={form.date} onChange={handleChange} required className={inputCls} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Start</label>
                        <input name="start_time" type="time" value={form.start_time} onChange={handleChange} required className={inputCls} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">End</label>
                        <input name="end_time" type="time" value={form.end_time} onChange={handleChange} required className={inputCls} />
                    </div>
                    <button type="submit" className="px-5 py-2.5 rounded-lg font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer">
                        Add slot
                    </button>
                </form>

                {slots.length === 0 ? (
                    <p className="text-slate-500">No slots yet. Add one above.</p>
                ) : (
                    <div className="flex flex-wrap gap-3">
                        {slots.map((s) => (
                            <div key={s.id} className="bg-white border border-slate-200 rounded-xl px-4 py-3 w-44 shadow-sm">
                                <p className="font-medium text-slate-900">{fmtDate(s.date)}</p>
                                <p className="text-slate-500 text-sm">{fmtTime(s.start_time)} – {fmtTime(s.end_time)}</p>
                                {s.is_booked ? (
                                    <span className="inline-block mt-2 text-xs text-amber-600">Booked</span>
                                ) : (
                                    <div className="mt-2">
                                        <HoldButton label="Delete" onConfirm={() => handleDeleteSlot(s.id)} />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {message && <p className="text-center text-sm text-slate-600">{message}</p>}

            {/* Appointments */}
            <section>
                <h2 className="text-2xl font-bold text-slate-900 mb-4">My appointments</h2>
                {appointments.length === 0 ? (
                    <p className="text-slate-500">No appointments booked yet.</p>
                ) : (
                    <div className="space-y-3">
                        {appointments.map((a) => (
                            <div key={a.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-sm">
                                <div>
                                    <p className="font-medium text-slate-900">{a.patient_name}</p>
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