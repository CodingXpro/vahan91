import { statusResponse } from "../utils/response.utils.js";
import type { Request, Response } from "express";
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../assets/records');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Generate unique filename with timestamp and random string
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        const filename = `${file.fieldname}-${uniqueSuffix}${extension}`;
        cb(null, filename);
    }
});

// File filter to allow only images
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    console.log(`[FILE FILTER] Checking file: ${file.originalname}, MIME type: ${file.mimetype}`);
    
    const allowedMimeTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/bmp',
        'image/tiff',
        'image/tif',
        'image/pjpeg', // Progressive JPEG
        'image/x-png'  // Alternative PNG MIME type
    ];

    // Also check file extension as fallback
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff', '.tif'];
    const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    
    const isMimeTypeAllowed = allowedMimeTypes.includes(file.mimetype.toLowerCase());
    const isExtensionAllowed = allowedExtensions.includes(fileExtension);
    
    console.log(`[FILE FILTER] MIME allowed: ${isMimeTypeAllowed}, Extension allowed: ${isExtensionAllowed}`);

    if (isMimeTypeAllowed || isExtensionAllowed) {
        console.log(`[FILE FILTER] ✅ File accepted: ${file.originalname}`);
        cb(null, true);
    } else {
        console.log(`[FILE FILTER] ❌ File rejected: ${file.originalname} (MIME: ${file.mimetype}, Extension: ${fileExtension})`);
        cb(new Error(`Only image files are allowed. Received: ${file.mimetype} (${fileExtension})`));
    }
};

// Multer configuration
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
        files: 10 // Maximum 10 files
    },
    fileFilter: fileFilter
});

// Flexible middleware that handles both single and multiple uploads
export const uploadImages = upload.fields([
    { name: 'image', maxCount: 1 },     // For single image upload
    { name: 'images', maxCount: 10 }    // For multiple images upload
]);

// Unified service function for single or multiple image upload
export const uploadImagesHandler = async (req: Request, res: Response) => {
    try {
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };
        
        // Check if any files were uploaded
        if (!files || Object.keys(files).length === 0) {
            return statusResponse.fail(res, 'No images uploaded', 400);
        }

        let allFiles: Express.Multer.File[] = [];
        let uploadType = '';

        // Handle single image upload (field name: 'image')
        if (files.image && files.image.length > 0) {
            allFiles = files.image;
            uploadType = 'single';
        }
        // Handle multiple images upload (field name: 'images')
        else if (files.images && files.images.length > 0) {
            allFiles = files.images;
            uploadType = 'multiple';
        }

        if (allFiles.length === 0) {
            return statusResponse.fail(res, 'No valid images found', 400);
        }

        // Process uploaded files
        const imagesData = allFiles.map(file => ({
            filename: file.filename,
            originalName: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            path: `/media/image/${file.filename}`,
            uploadedAt: new Date()
        }));

        // Return appropriate response based on upload type
        if (uploadType === 'single') {
            return statusResponse.ok(res, 'Image uploaded successfully', imagesData[0], 200);
        } else {
            return statusResponse.ok(res, `${allFiles.length} images uploaded successfully`, {
                count: allFiles.length,
                images: imagesData
            }, 200);
        }

    } catch (error) {
        console.error('Image upload error:', error);
        return statusResponse.fail(res, 'Failed to upload images', 500);
    }
};
