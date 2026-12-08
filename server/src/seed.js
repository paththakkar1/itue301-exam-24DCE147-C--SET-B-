import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Doctor } from './models/Doctor.js';
import { Appointment } from './models/Appointment.js';
import { calculateFee } from './utils/constants.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot';

async function seed() {
  await connectDB(MONGO_URI);

  await Promise.all([
    Appointment.deleteMany({}),
    Doctor.deleteMany({}),
    User.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Clinic Admin',
    email: 'admin@medislot.local',
    password: 'Password123!',
    phone: '9999900001',
    role: 'admin',
  });

  const doctorUsers = await User.create([
    {
      name: 'Dr. Ananya Rao',
      email: 'ananya@medislot.local',
      password: 'Password123!',
      phone: '9999900002',
      role: 'doctor',
    },
    {
      name: 'Dr. Vikram Mehta',
      email: 'vikram@medislot.local',
      password: 'Password123!',
      phone: '9999900003',
      role: 'doctor',
    },
    {
      name: 'Dr. Priya Nair',
      email: 'priya@medislot.local',
      password: 'Password123!',
      phone: '9999900004',
      role: 'doctor',
    },
  ]);

  const patient = await User.create({
    name: 'Rohan Sharma',
    email: 'rohan@medislot.local',
    password: 'Password123!',
    phone: '9876543210',
    role: 'patient',
  });

  const doctors = await Doctor.create([
    {
      name: 'Dr. Ananya Rao',
      specialization: 'Cardiology',
      consultationFee: 500,
      isAvailable: true,
      userId: doctorUsers[0]._id,
    },
    {
      name: 'Dr. Vikram Mehta',
      specialization: 'Dermatology',
      consultationFee: 600,
      isAvailable: true,
      userId: doctorUsers[1]._id,
    },
    {
      name: 'Dr. Priya Nair',
      specialization: 'Pediatrics',
      consultationFee: 450,
      isAvailable: false,
      userId: doctorUsers[2]._id,
    },
  ]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMidnightUTC = new Date(`${todayStr}T00:00:00.000Z`);
  await Appointment.create([
    {
      appointmentNo: `MS-${todayStr.replaceAll('-', '')}-1001`,
      patientId: patient._id,
      doctorId: doctors[0]._id,
      date: todayMidnightUTC,
      timeSlot: '09:30',
      visitType: 'video',
      fee: calculateFee(doctors[0].consultationFee, 'video'),
      status: 'booked',
    },
    {
      appointmentNo: `MS-${todayStr.replaceAll('-', '')}-1002`,
      patientId: patient._id,
      doctorId: doctors[1]._id,
      date: todayMidnightUTC,
      timeSlot: '10:30',
      visitType: 'in-person',
      fee: calculateFee(doctors[1].consultationFee, 'in-person'),
      status: 'checked-in',
    },
  ]);

  console.log('Seeded MediSlot database successfully.');
  console.log(`Admin: ${admin.email} / Password123!`);
  console.log(`Doctor: ${doctorUsers[0].email} / Password123!`);
  console.log(`Patient: ${patient.email} / Password123!`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
