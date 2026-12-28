import { useEffect, useState } from "react";
import { getDoctors, getDoctorSlots, bookAppointment, getAppointments, cancelAppointment } from "../api";
import StatusBadge from "../components/StatusBadge";
import HoldButton from "../components/HoldButton";
import { fmtDate, fmtTime } from "../utils/format";

export default function PatientDashboard() {
    const [doctors, setDoctors] = useState([]);
    const [selected, setSelected] = useState(null);
    const [slots, setSlots] = useState([]);
    const [reason, setReason] = useState("");
    const [appointments, setAppointments] = useState([]);
    const [message, setMessage] = useState("");

    const loadDoctors = async () => setDoctors((await getDoctors()).data);
    const loadAppointments = async () => setAppointments((await getAppointments()).data);

    useEffect(() => {
        loadDoctors();
        loadAppointments();
    }, []);

    const openDoctor = async (doc) => {
        setSelected(doc);
        setMessage("");
        setSlots((await getDoctorSlots(doc.id)).data);
    };

    const handleBook = async (slotId) => {
        setMessage("");
        try {
            await bookAppointment({ availability_id: slotId, reason });
            setReason("");
            setSlots((prev) => prev.filter((s) => s.id !== slotId));
            await loadAppointments();
            setMessage("✅ Appointment booked");
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const handleCancel = async (id) => {
        try {
            await cancelAppointment(id);
            setAppointments((prev) => prev.filter((a) => a.id !== id));
            if (selected) openDoctor(selected);
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    return (
        <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
            {/* Doctors */}
            <section>
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Find a doctor</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {doctors.map((d) => (
                        <button key={d.id} onClick={() => openDoctor(d)}
                            className={`text-left bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer
                ${selected?.id === d.id ? "border-teal-500 ring-2 ring-teal-100" : "border-slate-200"}`}>
                            <h3 className="font-semibold text-lg text-slate-900">{d.name}</h3>
                            <p className="text-teal-700 text-sm">{d.specialty}</p>
                            {d.bio && <p className="text-slate-500 text-sm mt-2">{d.bio}</p>}
                            <p className="text-slate-500 text-sm mt-2">Fee: ${Number(d.fee).toFixed(2)}</p>
                        </button>
                    ))}
                </div>
            </section>

            {/* Slots */}
            {selected && (
                <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <h2 className="text-xl font-bold text-slate-900 mb-1">Available slots — {selected.name}</h2>
                    <p className="text-slate-500 text-sm mb-4">Pick a time to book.</p>

                    <input value={reason} onChange={(e) => setReason(e.target.value)}
                        placeholder="Reason for visit (optional)"
                        className="w-full mb-4 px-3 py-2.5 rounded-lg bg-white border border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none transition" />

                    {slots.length === 0 ? (
                        <p className="text-slate-500">No open slots for this doctor.</p>
                    ) : (
                        <div className="flex flex-wrap gap-3">
                            {slots.map((s) => (
                                <div key={s.id} className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                                    <p className="font-medium text-slate-900">{fmtDate(s.date)}</p>
                                    <p className="text-slate-500 text-sm">{fmtTime(s.start_time)} – {fmtTime(s.end_time)}</p>
                                    <button onClick={() => handleBook(s.id)}
                                        className="mt-2 w-full py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors cursor-pointer">
                                        Book
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {message && <p className="text-center text-sm text-slate-600">{message}</p>}

            {/* My appointments */}
            <section>
                <h2 className="text-2xl font-bold text-slate-900 mb-4">My appointments</h2>
                {appointments.length === 0 ? (
                    <p className="text-slate-500">You have no appointments yet.</p>
                ) : (
                    <div className="space-y-3">
                        {appointments.map((a) => (
                            <div key={a.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-sm">
                                <div>
                                    <p className="font-medium text-slate-900">{a.doctor_name}</p>
                                    <p className="text-slate-500 text-sm">{fmtDate(a.date)} · {fmtTime(a.start_time)}–{fmtTime(a.end_time)}</p>
                                    {a.reason && <p className="text-slate-400 text-sm mt-1">Reason: {a.reason}</p>}
                                </div>
                                <div>
                                    <StatusBadge status={a.status} />
                                    <div className="mt-2">
                                        <HoldButton label="Cancel" onConfirm={() => handleCancel(a.id)} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}