# MediBook — Clinic Appointment Booking System

A full-stack web application for booking medical appointments online, built for CSCI426 – Advanced Web Programming (Phase 2).

Patients browse doctors and book open time slots, doctors manage their availability and appointments, and an admin oversees the whole system. Access is controlled with role-based access control (RBAC) and JWT authentication.

## Live Demo
- Frontend (GitHub Pages): https://khaledkarhani.github.io/clinic/
- Backend API (Railway): https://clinic-production-c56e3c79.up.railway.app/api

### Demo accounts
| Role   | Email            | Password  |
|--------|------------------|-----------|
| Admin  | admin@clinic.com | admin123  |
| Doctor | sara@clinic.com  | doctor123 |

Patients can register themselves from the Sign up page.

## Tech Stack
- Frontend: React (Vite), React Router, Tailwind CSS v4, Axios
- Backend: Node.js, Express
- Database: MySQL
- Auth: JWT (JSON Web Tokens) + bcrypt password hashing
- Hosting: GitHub Pages (frontend), Railway (backend + MySQL)

## Features
- Landing page plus email/password signup & login (hashed passwords, JWT sessions)
- Role-based access control with three roles:
  - Admin — create/delete doctors, view and manage all appointments
  - Doctor — manage availability slots, confirm/complete/cancel their appointments
  - Patient — browse doctors, book and cancel appointments
- Doctor availability slots — patients can only book open, future slots
- Appointment status workflow: pending → confirmed → completed
- Server-side validation and error handling, SQL transactions for safe booking
- Prevents overlapping slots and past-dated slots
- Polished UI: light theme, interactive buttons, press-and-hold to confirm destructive actions

## Database Schema
Four related tables:
- `users` — id, name, email, password (hashed), role
- `doctors` — user_id → users.id, specialty, bio, fee
- `availabilities` — doctor_id → users.id, date, start_time, end_time, is_booked
- `appointments` — availability_id → availabilities.id, patient_id → users.id, doctor_id → users.id, reason, status

## Getting Started (Local)

### Prerequisites
- Node.js
- MySQL running locally (e.g. via XAMPP)

### 1. Backend
Create `server/.env`:
```
JWT_SECRET=your_secret_here
```
Then:
```
cd server
npm install
npm start
```
The server auto-creates the database and tables and seeds sample data on first run. API runs on http://localhost:5000.

The backend also reads `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` from environment variables for cloud deployment (falling back to local XAMPP defaults).

### 2. Frontend
```
cd client
npm install
npm run dev
```
App runs on http://localhost:5173.

## Screenshots

### Landing page
![Landing page](screenshots/landing.png)

### Login
![Login](screenshots/login.png)

### Admin dashboard
![Admin dashboard](screenshots/admin-dashboard.png)

### Doctor dashboard
![Doctor dashboard](screenshots/doctor-dashboard.png)

### Patient dashboard
![Patient dashboard](screenshots/patient-dashboard.png)

## Deployment
- Backend + MySQL: deployed on Railway; the backend connects to the Railway MySQL instance via environment variables.
- Frontend: deployed to GitHub Pages with the `gh-pages` package (`npm run deploy` in `client/`). Uses HashRouter and a Vite `base` of `/clinic/` for correct routing on GitHub Pages.

## Author
Khaled — CSCI426 Phase 2 