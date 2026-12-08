# MediSlot — Multi-Speciality Clinic Appointment Platform

Full-stack clinic appointment booking and visit-tracking platform built with **React (Vite)**, **Express.js**, **MongoDB + Mongoose**, **jsonwebtoken**, **bcrypt**, **node-cache**, and **Node.js `events`**.

## Data Entities (Exact Collection Names)
- `User`: `name`, `email`, `password` (bcrypt hashed), `phone`, `role` (`patient` | `doctor` | `admin`)
- `Doctor`: `name`, `specialization`, `consultationFee`, `isAvailable`
- `Appointment`: `appointmentNo`, `patientId` (ref `User`), `doctorId` (ref `Doctor`), `date`, `timeSlot`, `visitType` (`in-person` | `video`), `fee`, `status` (`booked` | `checked-in` | `in-consultation` | `completed` | `cancelled`)

## Key Business Rules
- **Fee Calculation**: `in-person` = `doctor.consultationFee`; `video` = `Math.round(doctor.consultationFee * 0.8)` (e.g. ₹500 doctor, video = ₹400).
- **Allowed Time Slots**: `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, `12:30`.
- **Double-Booking Prevention**: Enforced both in the booking route and via a MongoDB partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`.
- **Fast Morning-Rush Reads (`node-cache`)**: `GET /api/doctors` and `GET /api/doctors/:id/slots` serve cached responses (`X-Cache: HIT` / `MISS`) and are invalidated via events on updates/bookings/cancellations.
- **Non-Blocking Events (`node:events`)**: `clinicEvents` emits `appointment:booked`, `appointment:statusChanged`, and `doctor:updated` using `setImmediate` so side effects do not block API responses.

## Setup & Run

1. **Configure environment**
   Copy `server/.env.example` to `server/.env` and set `MONGO_URI` and `JWT_SECRET`.

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Seed sample data (optional)**
   ```bash
   npm run seed
   ```
   Demo accounts (password `Password123!`):
   - Admin: `admin@medislot.local`
   - Doctor: `ananya@medislot.local`
   - Patient: `rohan@medislot.local`

4. **Start backend & frontend**
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   - API: `http://localhost:5000`
   - Client: `http://localhost:5173`

## Performance Evidence (Task 2 — Lazy Loading `DoctorPanel`)

Run `npm --prefix client run build` before and after lazy loading `DoctorPanel` (`React.lazy` + `Suspense`) and record the measured bundle sizes below:

| Build Mode | Main JS Bundle Size (kB) | Separate `DoctorPanel` Chunk |
| --- | --- | --- |
| Without lazy loading | _run `npm run build` to measure_ | No |
| With `React.lazy` (`DoctorPanel`) | _run `npm run build` to measure_ | Yes (`DoctorPanel-*.js`) |

