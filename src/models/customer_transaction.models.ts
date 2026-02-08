import mongoose, { Document, Schema } from 'mongoose';

export interface ICustomerTransaction extends Document {
  vehiclerecordId: string;
  recordTransactionType: 'seller' | 'buyer';
  userId: string;
  transactionType: 'purchase' | 'sale';
  name: string;
  contact: string;
  address: string;
  photo?: string;
  documents?: {
    aadhar?: string[];
    pan?: string[];
  };
  transactionDate: Date;
  paymentMode: 'Cash' | 'Bank Transfer' | 'Cheque' | 'Online';
  amount: number;
  transactionDetails?: string;
  receipt?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const CustomerTransactionSchema = new Schema({
  vehiclerecordId: {
    type: Schema.Types.ObjectId,
    ref: 'vehiclerecords',
    required: true
  },
  recordTransactionType:{
    type: String,
    enum: ['seller', 'buyer'],
    required: true
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'users',
    required: true
  },
  transactionType: {
    type: String,
    enum: ['purchase', 'sale'],
    required: true
  },
  name: {
    type: String,
    required: true
  },
  contact: {
    type: String,
    required: true
  },
  address: {
    type: String,
    required: true
  },
  photo: {
    type: String
  },
  documents: {
    aadhar: {
      type: [String],
      default: []
    },
    pan: {
      type: [String],
      default: []
    }
  },
  transactionDate: {
    type: Date,
    required: true
  },
  paymentMode: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'Cheque', 'Online'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  transactionDetails: {
    type: String
  },
  receipt: {
    type: [String],
    default: []
  }
}, {
  timestamps: true
});

export const CustomerTransaction = mongoose.model<ICustomerTransaction>('customertransactions', CustomerTransactionSchema);
