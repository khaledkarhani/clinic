import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:5000/api",
    headers: { "Content-Type": "application/json" },
});

// Attach the saved token to every request automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// --- Auth ---
export const loginReq = (data) => api.post("/auth/login", data);
export const signupReq = (data) => api.post("/auth/signup", data);
export const getMe = () => api.get("/auth/me");

// --- Doctors ---
export const getDoctors = () => api.get("/doctors");
export const getDoctor = (id) => api.get(`/doctors/${id}`);
export const createDoctor = (data) => api.post("/doctors", data);
export const updateDoctor = (id, data) => api.put(`/doctors/${id}`, data);
export const deleteDoctor = (id) => api.delete(`/doctors/${id}`);

// --- Availabilities ---
export const getDoctorSlots = (id) => api.get(`/doctors/${id}/availabilities`);
export const getMySlots = () => api.get("/my/availabilities");
export const createSlot = (data) => api.post("/availabilities", data);
export const deleteSlot = (id) => api.delete(`/availabilities/${id}`);

// --- Appointments ---
export const getAppointments = () => api.get("/appointments");
export const bookAppointment = (data) => api.post("/appointments", data);
export const setAppointmentStatus = (id, status) => api.put(`/appointments/${id}/status`, { status });
export const cancelAppointment = (id) => api.delete(`/appointments/${id}`);

export default api; 