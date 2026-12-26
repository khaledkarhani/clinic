const styles = {
    pending: "bg-amber-500/15 text-amber-400",
    confirmed: "bg-emerald-500/15 text-emerald-400",
    completed: "bg-blue-500/15 text-blue-400",
};

export default function StatusBadge({ status }) {
    return (
        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${styles[status] || "bg-slate-700 text-slate-300"}`}>
            {status}
        </span>
    );
}