import { useRef, useState } from "react";

export default function HoldButton({ onConfirm, label = "Hold to confirm", holdMs = 1200 }) {
    const [progress, setProgress] = useState(0);   // 0 → 100
    const [holding, setHolding] = useState(false);
    const rafRef = useRef(null);
    const startRef = useRef(0);

    const start = () => {
        setHolding(true);
        startRef.current = performance.now();
        const tick = (now) => {
            const pct = Math.min(100, ((now - startRef.current) / holdMs) * 100);
            setProgress(pct);
            if (pct >= 100) {
                stop();
                onConfirm();          // fires only when fully held
                return;
            }
            rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
    };

    const stop = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        setHolding(false);
        setProgress(0);
    };

    return (
        <button
            type="button"
            onMouseDown={start}
            onMouseUp={stop}
            onMouseLeave={stop}
            onTouchStart={start}
            onTouchEnd={stop}
            className="relative overflow-hidden select-none px-3 py-1.5 rounded-lg text-sm font-medium border border-red-300 text-red-600 hover:border-red-400 transition-colors cursor-pointer"
        >
            <span className="absolute inset-0 bg-red-600"
                style={{ width: `${progress}%`, transition: holding ? "none" : "width 150ms ease-out" }} />
            <span className={`relative ${progress > 45 ? "text-white" : ""}`}>
                {holding ? "Keep holding…" : label}
            </span>
        </button>
    );
}