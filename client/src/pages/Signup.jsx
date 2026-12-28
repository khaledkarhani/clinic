import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
    const { signup } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
            await signup(form.name, form.email, form.password);
            navigate("/");
        } catch (err) {
            setError(err.response?.data?.error || "Signup failed");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
            {/* Header with logo back to home */}
            <header className="border-b border-slate-100 bg-white">
                <div className="max-w-6xl mx-auto px-6 h-16 flex items-center">
                    <Link to="/" className="flex items-center gap-2 font-bold text-xl text-slate-900">
                        <span className="grid place-items-center w-9 h-9 rounded-xl bg-teal-600 text-white text-lg">+</span>
                        MediBook
                    </Link>
                </div>
            </header>

            {/* Signup card */}
            <div className="flex-1 flex items-center justify-center px-4 py-12">
                <form onSubmit={handleSubmit}
                    className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                    <h1 className="text-2xl font-bold text-slate-900 mb-1">Create your account</h1>
                    <p className="text-slate-500 text-sm mb-6">Sign up as a patient to book appointments</p>

                    <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
                    <input name="name" value={form.name} onChange={handleChange} required
                        className="w-full mb-4 px-3 py-2.5 rounded-lg bg-white border border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none transition" />

                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <input name="email" type="email" value={form.email} onChange={handleChange} required
                        className="w-full mb-4 px-3 py-2.5 rounded-lg bg-white border border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none transition" />

                    <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                    <input name="password" type="password" value={form.password} onChange={handleChange} required
                        className="w-full mb-6 px-3 py-2.5 rounded-lg bg-white border border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none transition" />

                    {error && <p className="text-red-600 text-sm mb-4 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}

                    <button type="submit" disabled={busy}
                        className="w-full py-2.5 rounded-lg font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0">
                        {busy ? "Creating..." : "Create account"}
                    </button>

                    <p className="text-sm text-slate-500 mt-5 text-center">
                        Have an account? <Link to="/login" className="text-teal-700 font-medium hover:underline">Log in</Link>
                    </p>
                </form>
            </div>
        </div>
    );
}