import mongoose, { Document, Schema } from 'mongoose';

export interface IUserProfile extends Document {
  userId: string; // Reference to Users model
  enableBiometric?: boolean;
  gstin?: string;
  officeAddress?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserProfileSchema: Schema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'users',
    required: true
  },
  enableBiometric: {
    type: Boolean,
    default: false
  },
  gstin: {
    type: String
  },
  officeAddress: {
    type: String
  },
  city: {
    type: String
  },
  state: {
    type: String
  },
  pinCode: {
    type: String
  }
}, {
  timestamps: true
});

// Create a unique index on userId to ensure one profile per user
UserProfileSchema.index({ userId: 1 }, { unique: true });

export const UserProfileExtended = mongoose.model<IUserProfile>('userextendeds', UserProfileSchema);
