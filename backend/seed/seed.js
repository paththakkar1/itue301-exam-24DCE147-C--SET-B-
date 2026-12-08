require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const doctorsData = [
  {
    name: 'Dr. Aarti Patel',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
    email: 'doctor@medislot.com',
    defaultPassword: 'Doctor@123',
    phone: '9876543210',
    preserveExistingUser: true,
  },
  {
    name: 'Dr. Rohan Mehta',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    isAvailable: true,
    email: 'rohan@medislot.com',
    defaultPassword: 'Rohan@123',
    phone: '9876543201',
    preserveExistingUser: false,
  },
  {
    name: 'Dr. Sneha Joshi',
    specialization: 'Dermatologist',
    consultationFee: 800,
    isAvailable: false,
    email: 'sneha@medislot.com',
    defaultPassword: 'Sneha@123',
    phone: '9876543202',
    preserveExistingUser: false,
  },
  {
    name: 'Dr. Vikram Shah',
    specialization: 'Orthopedic',
    consultationFee: 900,
    isAvailable: true,
    email: 'vikram@medislot.com',
    defaultPassword: 'Vikram@123',
    phone: '9876543203',
    preserveExistingUser: false,
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for safe idempotent seeding...');

    for (const item of doctorsData) {
      // 1. Find existing Doctor without deleting or changing existing IDs
      let doctorDoc = await Doctor.findOne({ name: item.name });
      if (!doctorDoc) {
        doctorDoc = await Doctor.create({
          name: item.name,
          specialization: item.specialization,
          consultationFee: item.consultationFee,
          isAvailable: item.isAvailable,
        });
        console.log(`Created Doctor: ${doctorDoc.name} (${doctorDoc._id})`);
      } else {
        console.log(`Preserved Doctor: ${doctorDoc.name} (${doctorDoc._id})`);
      }

      // 2. Find or create User account linked to doctorDoc._id
      const existingUser = await User.findOne({ email: item.email });
      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(item.defaultPassword, 10);
        const createdUser = await User.create({
          name: item.name,
          email: item.email,
          password: hashedPassword,
          phone: item.phone,
          role: 'doctor',
          doctorId: doctorDoc._id,
        });
        console.log(`Created doctor User: ${createdUser.email} (${createdUser._id}) -> Doctor ${doctorDoc._id}`);
      } else {
        if (!existingUser.doctorId) {
          await User.updateOne(
            { _id: existingUser._id },
            { $set: { doctorId: doctorDoc._id } }
          );
          console.log(`Linked existing doctor User ${existingUser.email} (${existingUser._id}) -> Doctor ${doctorDoc._id}`);
        } else {
          console.log(`Preserved existing doctor User: ${existingUser.email} (${existingUser._id})`);
        }
      }
    }

    await mongoose.connection.close();
    console.log('Safe idempotent seeding completed.');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();
