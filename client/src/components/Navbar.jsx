import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    return (
        <nav className="border-b border-slate-200 bg-white sticky top-0 z-10">
            <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <span className="grid place-items-center w-8 h-8 rounded-lg bg-teal-600 text-white">+</span>
                    MediBook
                </Link>
                <div className="flex items-center gap-4 text-sm">
                    {user ? (
                        <>
                            <span className="text-slate-500">{user.name} · <span className="text-teal-700 font-medium">{user.role}</span></span>
                            <button onClick={handleLogout}
                                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer">
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="text-slate-600 hover:text-teal-700 cursor-pointer">Login</Link>
                            <Link to="/signup" className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors cursor-pointer">Sign up</Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}