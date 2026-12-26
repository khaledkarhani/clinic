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
        <div className="flex justify-center px-4 py-20">
            <form onSubmit={handleSubmit} className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">
                <h1 className="text-2xl font-bold mb-1">Create account</h1>
                <p className="text-slate-400 text-sm mb-6">Sign up as a patient</p>

                <label className="block text-sm text-slate-300 mb-1">Full name</label>
                <input name="name" value={form.name} onChange={handleChange} required
                    className="w-full mb-4 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />

                <label className="block text-sm text-slate-300 mb-1">Email</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} required
                    className="w-full mb-4 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />

                <label className="block text-sm text-slate-300 mb-1">Password</label>
                <input name="password" type="password" value={form.password} onChange={handleChange} required
                    className="w-full mb-6 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-cyan-500 outline-none" />

                {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

                <button type="submit" disabled={busy}
                    className="w-full py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 font-semibold disabled:opacity-50">
                    {busy ? "Creating..." : "Sign up"}
                </button>

                <p className="text-sm text-slate-400 mt-5 text-center">
                    Have an account? <Link to="/login" className="text-cyan-400 hover:underline">Log in</Link>
                </p>
            </form>
        </div>
    );
}