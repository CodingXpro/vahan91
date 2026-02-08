import type { Request, Response } from 'express';
import { VehicleRecord } from '../models/vehicle_record.models';
import { CustomerTransaction } from '../models/customer_transaction.models';
import { RTODocuments } from '../models/rto_documents.models';
import mongoose from 'mongoose';
import { statusResponse } from '../utils/response.utils';

export const createRecord = async (req: Request, res: Response) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
        // Get userId from JWT middleware context
        const userId = (req.user as any)?.user_id as string | undefined;
        if (!userId) {
            return statusResponse.fail(res, 'Unauthorized', 401);
        }

        const {
            // Vehicle Record data
            vehicleNumber,
            manufacturer,
            carModel,
            variant,
            manufacturingDate,
            mileage,
            color,
            engineNumber,
            documents,
            images,
            
            // Customer Transaction data
            customerTransactions,
            
            // RTO Documents data
            rtoDocuments
        } = req.body;

        // Validate required fields
        if (!vehicleNumber) {
            return statusResponse.fail(res, 'vehicleNumber is required', 400);
        }

        // Check if vehicle record already exists
        const existingVehicle = await VehicleRecord.findOne({ vehicleNumber });
        if (existingVehicle) {
            return statusResponse.fail(res, 'Vehicle record with this number already exists', 409);
        }

        // Create Vehicle Record
        const vehicleRecord = new VehicleRecord({
            userId,
            vehicleNumber,
            manufacturer,
            carModel,
            variant,
            manufacturingDate,
            mileage,
            color,
            engineNumber,
            documents,
            images
        });

        const savedVehicleRecord = await vehicleRecord.save({ session });

        let savedTransactions = [];
        let savedRTODocuments = null;

        // Create Customer Transactions if provided (array)
        if (customerTransactions && Array.isArray(customerTransactions)) {
            for (const customerTransaction of customerTransactions) {
                const {
                    recordTransactionType,
                    transactionType,
                    name,
                    contact,
                    address,
                    photo,
                    documents: transactionDocuments,
                    transactionDate,
                    paymentMode,
                    amount,
                    transactionDetails,
                    receipt
                } = customerTransaction;

                // Validate required transaction fields
                if (!recordTransactionType || !transactionType || !name || !contact || !address || !transactionDate || !paymentMode || !amount) {
                    await session.abortTransaction();
                    return statusResponse.fail(res, 'Missing required fields for customer transaction', 400);
                }

                const transaction = new CustomerTransaction({
                    vehiclerecordId: savedVehicleRecord._id, // Updated field name
                    userId,
                    recordTransactionType,
                    transactionType,
                    name,
                    contact,
                    address,
                    photo,
                    documents: transactionDocuments,
                    transactionDate,
                    paymentMode,
                    amount,
                    transactionDetails,
                    receipt
                });

                const savedTransaction = await transaction.save({ session });
                savedTransactions.push(savedTransaction);

                // Update vehicle record with transaction reference
                await VehicleRecord.findByIdAndUpdate(
                    savedVehicleRecord._id,
                    { $push: { transactions: savedTransaction._id } },
                    { session }
                );
            }
        }

        // Create RTO Documents if provided
        if (rtoDocuments) {
            const {
                form28,
                form29,
                form30,
                affidavit,
                otherDocuments
            } = rtoDocuments;

            const rtoDoc = new RTODocuments({
                vehiclerecordId: savedVehicleRecord._id, // Updated field name
                userId,
                form28,
                form29,
                form30,
                affidavit,
                otherDocuments
            });

            savedRTODocuments = await rtoDoc.save({ session });

            // Update vehicle record with RTO documents reference
            await VehicleRecord.findByIdAndUpdate(
                savedVehicleRecord._id,
                { rtoDocuments: savedRTODocuments._id },
                { session }
            );
        }

        await session.commitTransaction();

        // Return success response with populated data
        return statusResponse.ok(
            res, 
            'Vehicle record created successfully', 
            {
                recordId: savedVehicleRecord._id,
                vehicleNumber: savedVehicleRecord.vehicleNumber,
                transactions: savedTransactions,
                rtoDocuments: savedRTODocuments
            },
            201
        );

    } catch (error) {
        await session.abortTransaction();
        console.error('Error creating vehicle record:', error);
        return statusResponse.fail(
            res, 
            'Internal server error', 
            500,
            { error: error instanceof Error ? error.message : 'Unknown error' }
        );
    } finally {
        session.endSession();
    }
}

export const updateRecord = async (req: Request, res: Response) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    
    try {
        // Get userId from JWT middleware context
        const userId = (req.user as any)?.user_id as string | undefined;
        if (!userId) {
            return statusResponse.fail(res, 'Unauthorized', 401);
        }

        const { recordId } = req.params;
        const {
            // Vehicle Record data
            vehicleNumber,
            manufacturer,
            carModel,
            variant,
            manufacturingDate,
            mileage,
            color,
            engineNumber,
            documents,
            images,
            
            // Customer Transaction data
            customerTransactions,
            
            // RTO Documents data
            rtoDocuments
        } = req.body;

        // Validate recordId
        if (!recordId || !mongoose.Types.ObjectId.isValid(recordId)) {
            return statusResponse.fail(res, 'Valid recordId is required', 400);
        }

        // Find existing vehicle record
        const existingRecord = await VehicleRecord.findById(recordId);
        if (!existingRecord) {
            return statusResponse.fail(res, 'Vehicle record not found', 404);
        }

        // Check if vehicle number is being changed and if it already exists
        if (vehicleNumber && vehicleNumber !== existingRecord.vehicleNumber) {
            const duplicateVehicle = await VehicleRecord.findOne({ 
                vehicleNumber,
                _id: { $ne: recordId }
            });
            if (duplicateVehicle) {
                return statusResponse.fail(res, 'Vehicle record with this number already exists', 409);
            }
        }

        // Update Vehicle Record
        const updateData: any = {};
        if (vehicleNumber !== undefined) updateData.vehicleNumber = vehicleNumber;
        if (manufacturer !== undefined) updateData.manufacturer = manufacturer;
        if (carModel !== undefined) updateData.carModel = carModel;
        if (variant !== undefined) updateData.variant = variant;
        if (manufacturingDate !== undefined) updateData.manufacturingDate = manufacturingDate;
        if (mileage !== undefined) updateData.mileage = mileage;
        if (color !== undefined) updateData.color = color;
        if (engineNumber !== undefined) updateData.engineNumber = engineNumber;
        if (documents !== undefined) updateData.documents = documents;
        if (images !== undefined) updateData.images = images;

        const updatedVehicleRecord = await VehicleRecord.findByIdAndUpdate(
            recordId,
            updateData,
            { new: true, session }
        );

        let updatedTransactions = [];
        let updatedRTODocuments = null;

        // Create new Customer Transactions if provided (array)
        if (customerTransactions && Array.isArray(customerTransactions)) {
            for (const customerTransaction of customerTransactions) {
                const {
                    recordTransactionType,
                    transactionType,
                    name,
                    contact,
                    address,
                    photo,
                    documents: transactionDocuments,
                    transactionDate,
                    paymentMode,
                    amount,
                    transactionDetails,
                    receipt
                } = customerTransaction;

                // Always create new transaction (don't update existing ones)
                // This allows multiple transactions of different types
                if (!recordTransactionType || !transactionType || !name || !contact || !address || !transactionDate || !paymentMode || !amount) {
                    await session.abortTransaction();
                    return statusResponse.fail(res, 'Missing required fields for new customer transaction', 400);
                }

                const newTransaction = new CustomerTransaction({
                    vehiclerecordId: recordId,
                    userId: existingRecord.userId,
                    recordTransactionType,
                    transactionType,
                    name,
                    contact,
                    address,
                    photo,
                    documents: transactionDocuments,
                    transactionDate,
                    paymentMode,
                    amount,
                    transactionDetails,
                    receipt
                });

                const savedTransaction = await newTransaction.save({ session });
                updatedTransactions.push(savedTransaction);

                // Update vehicle record with transaction reference
                await VehicleRecord.findByIdAndUpdate(
                    recordId,
                    { $push: { transactions: savedTransaction._id } },
                    { session }
                );
            }
        }

        // Update RTO Documents if provided
        if (rtoDocuments) {
            const {
                form28,
                form29,
                form30,
                affidavit,
                otherDocuments
            } = rtoDocuments;

            // Check if RTO documents exist
            const existingRTODocs = await RTODocuments.findOne({ vehiclerecordId: recordId });
            
            if (existingRTODocs) {
                // Update existing RTO documents
                const rtoUpdateData: any = {};
                if (form28 !== undefined) rtoUpdateData.form28 = form28;
                if (form29 !== undefined) rtoUpdateData.form29 = form29;
                if (form30 !== undefined) rtoUpdateData.form30 = form30;
                if (affidavit !== undefined) rtoUpdateData.affidavit = affidavit;
                if (otherDocuments !== undefined) rtoUpdateData.otherDocuments = otherDocuments;

                updatedRTODocuments = await RTODocuments.findByIdAndUpdate(
                    existingRTODocs._id,
                    rtoUpdateData,
                    { new: true, session }
                );
            } else {
                // Create new RTO documents if they don't exist
                const newRTODoc = new RTODocuments({
                    vehiclerecordId: recordId,
                    userId: existingRecord.userId,
                    form28,
                    form29,
                    form30,
                    affidavit,
                    otherDocuments
                });

                updatedRTODocuments = await newRTODoc.save({ session });

                // Update vehicle record with RTO documents reference
                await VehicleRecord.findByIdAndUpdate(
                    recordId,
                    { rtoDocuments: updatedRTODocuments._id },
                    { session }
                );
            }
        }

        await session.commitTransaction();

        return statusResponse.ok(
            res, 
            'Vehicle record updated successfully', 
            {
                recordId: recordId
            }
        );

    } catch (error) {
        await session.abortTransaction();
        console.error('Error updating vehicle record:', error);
        return statusResponse.fail(
            res, 
            'Internal server error', 
            500,
            { error: error instanceof Error ? error.message : 'Unknown error' }
        );
    } finally {
        session.endSession();
    }
}

export const recordSold = async (req: Request, res: Response) => {
    try {
        // Get userId from JWT middleware context
        const userId = (req.user as any)?.user_id as string | undefined;
        if (!userId) {
            return statusResponse.fail(res, 'Unauthorized', 401);
        }

        const { recordId } = req.params;

        if (!recordId || !mongoose.Types.ObjectId.isValid(recordId)) {
            return statusResponse.fail(res, 'Valid recordId is required', 400);
        }
        
        // Find existing vehicle record to verify ownership
        const existingRecord = await VehicleRecord.findById(recordId);
        if (!existingRecord) {
            return statusResponse.fail(res, 'Vehicle record not found', 404);
        }
        
        // Verify the record belongs to the authenticated user
        if (existingRecord.userId.toString() !== userId) {
            return statusResponse.fail(res, 'Not authorized to update this record', 403);
        }

        // Automatically mark the vehicle as sold (true)
        const updatedVehicleRecord = await VehicleRecord.findByIdAndUpdate(
            recordId,
            { isSold: true },
            { new: true }
        );

        if (!updatedVehicleRecord) {
            return statusResponse.fail(res, 'Vehicle record not found', 404);
        }

        return statusResponse.ok(
            res, 
            'Vehicle record sold status updated successfully', 
            {
                recordId: recordId
            }
        );
    } catch (error) {
        console.error('Error updating vehicle record sold status:', error);
        return statusResponse.fail(res, 'Internal server error', 500);
    }
}
    
export const getRecords = async (req: Request, res: Response) => {
    try {
        const userId = (req.user as any)?.user_id as string | undefined;
        if (!userId) {
            return statusResponse.fail(res, 'Unauthorized', 401);
        }

        // Get only unsold vehicle records for the user with populated relationships
        const vehicleRecords = await VehicleRecord.find({ 
            userId,
            isSold: false // Only get vehicles that are not marked as sold
        })
        .populate({
            path: 'rtoDocuments',
            model: 'rtodocuments'
        })
        .populate({
            path: 'transactions',
            model: 'customertransactions'
        });
        
        // Return vehicle records with populated RTO documents and transactions
        return statusResponse.ok(res, 'Data fetched successfully', {
            vehicleRecords
        }, 200);
    } catch (error) {
        console.error('Error fetching user data:', error);
        return statusResponse.fail(res, 'Internal server error', 500);
    }
}

export const getSoldRecords = async (req: Request, res: Response) => {
    try {
        const userId = (req.user as any)?.user_id as string | undefined;
        if (!userId) {
            return statusResponse.fail(res, 'Unauthorized', 401);
        }

        // Get only sold vehicle records for the user with populated relationships
        const vehicleRecords = await VehicleRecord.find({ 
            userId,
            isSold: true // Only get vehicles that are marked as sold
        })
        .populate({
            path: 'rtoDocuments',
            model: 'rtodocuments'
        })
        .populate({
            path: 'transactions',
            model: 'customertransactions'
        });
        
        // Return vehicle records with populated RTO documents and transactions
        return statusResponse.ok(res, 'Sold vehicle records fetched successfully', {
            vehicleRecords
        }, 200);
    } catch (error) {
        console.error('Error fetching sold vehicle records:', error);
        return statusResponse.fail(res, 'Internal server error', 500);
    }
}