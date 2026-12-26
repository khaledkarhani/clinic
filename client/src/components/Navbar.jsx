import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <nav className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
            <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
                <Link to="/" className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                    Clinic Booking
                </Link>
                <div className="flex items-center gap-4 text-sm">
                    {user ? (
                        <>
                            <span className="text-slate-400">{user.name} · <span className="text-cyan-400">{user.role}</span></span>
                            <button onClick={handleLogout} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100">
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="text-slate-300 hover:text-white">Login</Link>
                            <Link to="/signup" className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white">Sign up</Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}