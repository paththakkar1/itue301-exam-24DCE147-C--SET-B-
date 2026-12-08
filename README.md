# MediSlot — Multi-Speciality Clinic Appointment Platform

Full-stack clinic appointment booking and visit-tracking platform built with **React (Vite)** (`/frontend`), **Express.js** (`/backend`), **MongoDB + Mongoose**, **jsonwebtoken**, **bcrypt**, **node-cache**, and **Node.js `events`**.

## Project Structure
- `/frontend` — React (Vite) SPA (`AppointmentCard`, `NavBar`, `ProtectedRoute`, `LoginPage`, `BookAppointmentPage`, `MyAppointmentsPage`, lazy-loaded `DoctorPanel`, `AdminDashboard`)
- `/backend` — Express.js REST API (`/api/v1/*`), Mongoose models (`User`, `Doctor`, `Appointment`), middleware pipeline, `node-cache`, and `EventEmitter` reminder listener

## Data Entities (Exact Collection Names)
- `User`: `name`, `email`, `password` (bcrypt hashed, `select: false`), `phone` (10-digit pattern), `role` (`patient` | `doctor` | `admin`)
- `Doctor`: `name`, `specialization`, `consultationFee` (100–5000), `isAvailable`
- `Appointment`: `appointmentNo`, `patientId` (ref `User`), `doctorId` (ref `Doctor`), `date` (midnight UTC `Date`), `timeSlot`, `visitType` (`in-person` | `video`), `fee`, `status` (`booked` | `checked-in` | `in-consultation` | `completed` | `cancelled`)

## Key Business Rules
- **Fee Calculation**: `in-person` = `doctor.consultationFee`; `video` = `Math.round(doctor.consultationFee * 0.8)` (e.g. ₹500 doctor, video = ₹400).
- **Allowed Time Slots**: `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, `12:30`.
- **Double-Booking Prevention**: Enforced both in `POST /api/v1/appointments` and via a MongoDB partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`.
- **Fast Morning-Rush Reads (`node-cache`)**: `GET /api/v1/doctors` serves cached responses (`X-Cache: HIT` / `MISS`, 60s TTL) and is invalidated on `PATCH /api/v1/doctors/:id`.
- **Non-Blocking Events (`node:events`)**: `appointmentEvents` emits `appointment-booked` so `reminderListener.js` simulates a 2s SMS reminder without blocking the `201` API response.

## Setup & Run

1. **Configure environment**
   - Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI` and `JWT_SECRET`.
   - Ensure `frontend/.env` has `VITE_API_URL=http://localhost:5000`.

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
   - Frontend: `http://localhost:5173`

## Performance Evidence (Task 2 — Lazy Loading `DoctorPanel`)

Run `npm --prefix frontend run build` before and after lazy loading `DoctorPanel` (`React.lazy` + `Suspense`) and record the measured bundle sizes below:

| Build Mode | Main JS Bundle Size (kB) | Separate `DoctorPanel` Chunk |
| --- | --- | --- |
| Without lazy loading | _run `npm run build` to measure_ | No |
| With `React.lazy` (`DoctorPanel`) | _run `npm run build` to measure_ | Yes (`DoctorPanel-*.js`) |

## Richardson Maturity Model (Task 3)

This API reaches **Level 2** of the Richardson Maturity Model because it exposes distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return JSON payloads without HATEOAS hypermedia links.

## Cache Response-Time Evidence (Task 5b)

Measure 3 `MISS` and 3 `HIT` requests to `GET /api/v1/doctors` in Postman and record the response times below:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | _record ms_ | _record ms_ |
| 2 | _record ms_ | _record ms_ |
| 3 | _record ms_ | _record ms_ |
| **Average** | _avg ms_ | _avg ms_ |

_Interpretation: Serving the doctor list from in-memory `node-cache` eliminates MongoDB round-trips and BSON deserialization during the morning rush, significantly reducing response latency on `HIT` requests._

## Scaling Analysis (Task 5d — 3 Instances Behind a Load Balancer)

Running 3 Express instances behind a load balancer breaks in-process state because each instance has its own memory: **`node-cache`** will serve stale doctor availability on instances 2 and 3 after instance 1 invalidates its local cache, and the in-process **`EventEmitter`** only runs listeners on the instance that handled the request (and loses queued work on crash). Additionally, a plain application-level **`findOne` slot-clash check** suffers from a race condition when two patients book the same slot on different instances simultaneously. To keep every API instance **stateless**, replace `node-cache` with a shared **Redis** cache, replace the local `EventEmitter` with a durable message queue (**BullMQ/Redis** or **RabbitMQ**), and rely on MongoDB's **atomic partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`status != 'cancelled'`) so concurrent double-bookings fail deterministically with `11000` (`409 Conflict`).
