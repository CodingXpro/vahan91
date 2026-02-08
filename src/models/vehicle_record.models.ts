import mongoose, { Document, Schema } from 'mongoose';

export interface IVehicleRecord extends Document {
  _id: string;
  userId: string;
  vehicleNumber: string;
  manufacturer: string;
  carModel: string;
  variant?: string;
  manufacturingDate?: {
    month: number;
    year: number;
  };
  mileage?: number;
  color?: string;
  engineNumber?: string;
  documents?: {
    rc?: string[];
    puc?: string[];
    insurance?: string[];
  };
  images?: string[];
  transactions?: string[]; // Reference to CustomerTransaction
  rtoDocuments?: string;    // Reference to RTO Documents
  createdAt: Date;
  updatedAt: Date;
}

const VehicleRecordSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'users',
    required: true
  },
  vehicleNumber: {
    type: String,
    required: true
  },
  manufacturer: {
    type: String
  },
  carModel: {
    type: String
  },
  variant: {
    type: String
  },
  manufacturingDate: {
    month: {
      type: Number
    },
    year: {
      type: Number
    }
  },
  mileage: {
    type: Number,
    default: 0
  },
  color: {
    type: String
  },
  engineNumber: {
    type: String
  },
  documents: {
    rc: {
      type: [String],
      default: []
    },
    puc: {
      type: [String],
      default: []
    },
    insurance: {
      type: [String],
      default: []
    }
  },
  images: [{
    type: String
  }],
  transactions: [{
    type: Schema.Types.ObjectId,
    ref: 'customertransactions'
  }],
  rtoDocuments: {
    type: Schema.Types.ObjectId,
    ref: 'rtodocuments'
  },
  isSold: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

export const VehicleRecord = mongoose.model<IVehicleRecord>('vehiclerecords', VehicleRecordSchema);
