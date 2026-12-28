// "2026-12-30" -> "30/12/2026"
export function fmtDate(d) {
    if (!d) return "";
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
}

// "19:39:00" -> "7:39 PM"
export function fmtTime(t) {
    if (!t) return "";
    const [hStr, min] = t.split(":");
    let h = Number(hStr);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;              // 0 and 12 both show as 12
    return `${h}:${min} ${ampm}`;
}