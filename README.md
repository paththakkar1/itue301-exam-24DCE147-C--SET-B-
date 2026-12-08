# MediSlot — Clinic Appointment Booking System

CHARUSAT ITUE301 (Advanced Web Development Frameworks) Open-Book Practical Examination — **Set B**.

- **Student Roll No:** D25DCE164
- **Batch:** C
- **Repository:** `https://github.com/PoojanThakarM/itue301-exam-D25DCE164-C`

MediSlot is a multi-speciality clinic appointment booking platform allowing patients to register, sign in, book in-person or video appointments, and track/cancel bookings, while doctors manage visit status transitions and availability. It prevents double-booking, caches doctor listings in memory with `node-cache`, and triggers asynchronous SMS reminder simulations via Node.js `EventEmitter`.

---

## Technologies Used

- **Frontend:** React.js, Vite, React Router, JavaScript, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Community Server, Mongoose
- **Auth & Utilities:** `jsonwebtoken` (JWT, 1h expiry), `bcrypt`, `node-cache`, Node.js `events` (`EventEmitter`), `dotenv`, `cors`

---

## Project Folder Structure

```text
AWDF_EXTERNAL/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── seed/seed.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Environment Variables

Create `.env` files from the provided `.env.example` templates (never commit real `.env` files).

**Backend (`backend/.env`):**
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_strong_secret_key
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:5000/api/v1
```

---

## Setup & Run Instructions

### 1. MongoDB Setup
Ensure MongoDB Community Server is running locally on `127.0.0.1:27017`.

### 2. Backend Installation & Run
```bash
cd backend
npm install
npm run seed
node server.js
```
*(You can also use `npm start`, which executes `node server.js`.)*
`npm run seed` seeds 4 doctors (including 1 with `isAvailable: false`) and a doctor account (`doctor@medislot.com` / `Doctor@123`).

### 3. Frontend Installation & Run
```bash
cd frontend
npm install
npm run dev
```
Open the Vite dev URL (typically `http://localhost:5173`) in your browser while the backend is running on `http://localhost:5000`.

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a new patient account (always assigns `patient` role) |
| `POST` | `/auth/login` | Public | Authenticate user and return 1-hour JWT + user info |
| `GET` | `/doctors` | Public | List all doctors (cached with `node-cache`, key `doctors:all`, TTL 60s) |
| `PATCH` | `/doctors/:id` | Doctor | Update doctor `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/appointments` | Patient | Validate input, prevent slot clash, compute fee on server, emit reminder |
| `GET` | `/appointments/my` | Patient | List logged-in patient's appointments sorted newest first |
| `PATCH` | `/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment owned by the patient |
| `PATCH` | `/appointments/:id/status` | Doctor | Advance status: `booked → checked-in → in-consultation → completed` |

---

## Richardson Maturity Model (RMM)

**Level: Level 2 (HTTP Verbs & Status Codes)**

The API exposes resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) paired with accurate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`). It does not embed HATEOAS hypermedia controls in responses, so it meets Level 2 rather than Level 3.

---

## Lazy-Loading Bundle-Size Comparison (`npm run build`)

| Build Stage | Main JS Bundle | Main Bundle Size (Raw / Gzip) | Separate `DoctorPanel` Chunk |
|---|---|---|---|
| Before `React.lazy()` | `dist/assets/index-LMx-O2oE.js` | `280.24 kB` / `87.81 kB` | None (bundled in main) |
| After `React.lazy()` | `dist/assets/index-CDrsjsu1.js` | `279.52 kB` / `88.01 kB` | `dist/assets/DoctorPanel-CMrlZ2c2.js` (`2.14 kB` / `0.98 kB`) |

---

## Cache Performance Evidence (`GET /api/v1/doctors`)

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
|---|---|---|
| 1 | `12.58` | `0.97` |
| 2 | `2.97` | `0.71` |
| 3 | `2.45` | `0.69` |
| **Average** | **`6.00 ms`** | **`0.79 ms`** |

In-memory `node-cache` hits are roughly **7.6× faster** on average (`0.79 ms` vs `6.00 ms`) because they serve the serialized doctor list directly from RAM instead of querying MongoDB.

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)

In a stateless multi-instance deployment, per-process `node-cache` diverges across instances—invalidating `doctors:all` on one server leaves stale data on the other two—so it must be replaced with a shared **Redis** cache. Similarly, an in-process `EventEmitter` only notifies listeners in the originating instance and loses pending reminders on restart, so background jobs should move to a durable message queue (**BullMQ/Redis** or **RabbitMQ**). Finally, read-then-write slot checks (`findOne` then `create`) suffer from race conditions across concurrent instances; enforcing a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (for `status !== 'cancelled'`) guarantees atomic double-booking prevention at the database layer.
