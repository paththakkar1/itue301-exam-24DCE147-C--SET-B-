import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 100,
      max: 5000,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'Doctor',
  }
);

doctorSchema.index({ isAvailable: 1, specialization: 1 });

export const Doctor = mongoose.model('Doctor', doctorSchema, 'Doctor');
