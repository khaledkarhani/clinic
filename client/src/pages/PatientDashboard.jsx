import { useEffect, useState } from "react";
import { getDoctors, getDoctorSlots, bookAppointment, getAppointments, cancelAppointment } from "../api";
import StatusBadge from "../components/StatusBadge";

export default function PatientDashboard() {
    const [doctors, setDoctors] = useState([]);
    const [selected, setSelected] = useState(null);   // the doctor whose slots are open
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
            setSlots((prev) => prev.filter((s) => s.id !== slotId)); // drop the booked slot
            await loadAppointments();
            setMessage("✅ Appointment booked");
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    const handleCancel = async (id) => {
        if (!window.confirm("Cancel this appointment?")) return;
        try {
            await cancelAppointment(id);
            setAppointments((prev) => prev.filter((a) => a.id !== id));
            if (selected) openDoctor(selected);  // the freed slot reappears
        } catch (err) {
            setMessage("❌ " + (err.response?.data?.error || err.message));
        }
    };

    return (
        <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
            {/* Doctors */}
            <section>
                <h2 className="text-2xl font-bold mb-4">Find a doctor</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {doctors.map((d) => (
                        <button key={d.id} onClick={() => openDoctor(d)}
                            className={`text-left bg-slate-900 border rounded-2xl p-5 hover:border-cyan-500 transition
                ${selected?.id === d.id ? "border-cyan-500" : "border-slate-800"}`}>
                            <h3 className="font-semibold text-lg">{d.name}</h3>
                            <p className="text-cyan-400 text-sm">{d.specialty}</p>
                            {d.bio && <p className="text-slate-400 text-sm mt-2">{d.bio}</p>}
                            <p className="text-slate-500 text-sm mt-2">Fee: ${Number(d.fee).toFixed(2)}</p>
                        </button>
                    ))}
                </div>
            </section>

            {/* Slots for the selected doctor */}
            {selected && (
                <section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
                    <h2 className="text-xl font-bold mb-1">Available slots — {selected.name}</h2>
                    <p className="text-slate-400 text-sm mb-4">Pick a time to book.</p>

                    <input value={reason} onChange={(e) => setReason(e.target.value)}
                        placeholder="Reason for visit (optional)"
                        className="w-full mb-4 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />

                    {slots.length === 0 ? (
                        <p className="text-slate-500">No open slots for this doctor.</p>
                    ) : (
                        <div className="flex flex-wrap gap-3">
                            {slots.map((s) => (
                                <div key={s.id} className="bg-slate-800 rounded-xl px-4 py-3">
                                    <p className="font-medium">{s.date}</p>
                                    <p className="text-slate-400 text-sm">{s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}</p>
                                    <button onClick={() => handleBook(s.id)}
                                        className="mt-2 w-full py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-sm font-semibold hover:opacity-90">
                                        Book
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {message && <p className="text-center text-sm text-slate-300">{message}</p>}

            {/* My appointments */}
            <section>
                <h2 className="text-2xl font-bold mb-4">My appointments</h2>
                {appointments.length === 0 ? (
                    <p className="text-slate-500">You have no appointments yet.</p>
                ) : (
                    <div className="space-y-3">
                        {appointments.map((a) => (
                            <div key={a.id} className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-5 py-4">
                                <div>
                                    <p className="font-medium">{a.doctor_name}</p>
                                    <p className="text-slate-400 text-sm">{a.date} · {a.start_time.slice(0, 5)}–{a.end_time.slice(0, 5)}</p>
                                    {a.reason && <p className="text-slate-500 text-sm mt-1">Reason: {a.reason}</p>}
                                </div>
                                <div className="text-right">
                                    <StatusBadge status={a.status} />
                                    <button onClick={() => handleCancel(a.id)}
                                        className="block mt-2 text-sm text-red-400 hover:text-red-300">Cancel</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}