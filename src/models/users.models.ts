import mongoose, { Document, Schema } from 'mongoose';

export interface IUsers extends Document {
  userId: string; // Reference to Auth model
  businessName: string;
  businessType: string;
  phoneNumber: string;
  createdAt: Date;
  updatedAt: Date;
  email: string;
  password: string;
  stages: string;
}

const UsersSchema: Schema = new Schema({
  email: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
  },
  businessName: {
    type: String,
  },
  businessType: {
    type: String,
  },
  phoneNumber: {
    type: String,
  },
  stages: {
    type: String,
    default: 'ACCOUNT_CREATED'
  }
}, {
  timestamps: true
});

// Virtual to populate extended profile
UsersSchema.virtual('extended', {
  ref: 'userextendeds',
  localField: '_id',
  foreignField: 'userId',
  justOne: true,
});

// Ensure virtuals are included when sending JSON/objects
UsersSchema.set('toJSON', { virtuals: true });
UsersSchema.set('toObject', { virtuals: true });

export const UsersProfile = mongoose.model<IUsers>('users', UsersSchema);
