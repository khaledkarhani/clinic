import { Link } from "react-router-dom";
import heroImg from "../assets/hero.jpg";

export default function Home() {
    return (
        <div className="min-h-screen bg-white text-slate-800">
            {/* Top nav */}
            <header className="border-b border-slate-100">
                <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2 font-bold text-xl text-slate-900">
                        <span className="grid place-items-center w-9 h-9 rounded-xl bg-teal-600 text-white text-lg">+</span>
                        MediBook
                    </Link>
                    <nav className="flex items-center gap-2">
                        <Link to="/login"
                            className="px-4 py-2 rounded-lg font-medium text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors" cursor-pointer>
                            Log in
                        </Link>
                        <Link to="/signup"
                            className="px-4 py-2 rounded-lg font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm hover:shadow-md transition-all" cursor-pointer>
                            Sign up
                        </Link>
                    </nav>
                </div>
            </header>

            {/* Hero */}
            <main className="max-w-6xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
                <div>


                    <h1 className="mt-5 text-4xl lg:text-5xl font-extrabold leading-tight text-slate-900">
                        Your health, booked in <span className="text-teal-600">seconds</span>.
                    </h1>

                    <p className="mt-5 text-lg text-slate-600 max-w-md">
                        Find the right doctor, see their real availability, and book your appointment online — no phone calls, no waiting rooms.
                    </p>

                    <div className="mt-8 flex flex-wrap gap-4">
                        <Link to="/signup"
                            className="px-6 py-3 rounded-xl font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200" cursor-pointer>
                            Book an appointment
                        </Link>
                        <Link to="/login"
                            className="px-6 py-3 rounded-xl font-semibold text-teal-700 bg-white border border-teal-200 hover:border-teal-400 hover:bg-teal-50 hover:-translate-y-0.5 transition-all duration-200" cursor-pointer>
                            I already have an account
                        </Link>
                    </div>

                    <div className="mt-10 flex items-center gap-8 text-sm text-slate-500">
                        <div><span className="block font-bold text-slate-900 text-xl">500+</span> patients</div>
                        <div><span className="block font-bold text-slate-900 text-xl">30+</span> doctors</div>
                        <div><span className="block font-bold text-slate-900 text-xl">24/7</span> booking</div>
                    </div>
                </div>

                {/* Hero image */}
                <div className="relative">
                    <div className="absolute -inset-4 bg-teal-100/60 rounded-[2rem] -rotate-2"></div>
                    <img src={heroImg} alt="Doctor with a patient"
                        className="relative rounded-3xl shadow-xl w-full object-cover aspect-[4/3]" />
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-slate-100">
                <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-slate-400 flex flex-wrap justify-between gap-2">
                    <span>© 2026 MediBook Clinic</span>
                    <span>Built for CSCI426</span>
                </div>
            </footer>
        </div>
    );
}