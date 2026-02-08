import mongoose from "mongoose";
import dotenv from 'dotenv';
dotenv.config();

export const ConnectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || '', {
            dbName: 'dev_vahan91',
        });
        console.log("MongoDB connected");
    } catch (error) {
        console.log("MongoDB connection error", error);
        process.exit(1);
    }
}
