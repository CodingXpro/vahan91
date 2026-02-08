import mongoose, { Document, Schema } from 'mongoose';

export interface IRTODocuments extends Document {
  _id: string;
  vehiclerecordId: string;
  userId: string;
  form28?: string[];
  form29?: string[];
  form30?: string[];
  affidavit?: string[];
  otherDocuments?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const RTODocumentsSchema = new Schema({
  vehiclerecordId: {
    type: Schema.Types.ObjectId,
    ref: 'vehiclerecords',
    required: true
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'users',
    required: true
  },
  form28: {
    type: [String],
    default: []
  },
  form29: {
    type: [String],
    default: []
  },
  form30: {
    type: [String],
    default: []
  },
  affidavit: {
    type: [String],
    default: []
  },
  otherDocuments: [{
    type: String
  }]
}, {
  timestamps: true
});

export const RTODocuments = mongoose.model<IRTODocuments>('rtodocuments', RTODocumentsSchema);
