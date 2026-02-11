import express from 'express';
import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { 
    uploadImages,
    uploadImagesHandler
} from '../services/media.services.js';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router: Router = express.Router();

// Debug middleware to log all requests
router.use((req, res, next) => {
    console.log(`[MEDIA ROUTES] ${req.method} ${req.path} - Content-Type: ${req.headers['content-type']}`);
    next();
});

// Test route to verify media routes are working
router.get('/test', (req, res) => {
    res.json({ message: 'Media routes are working!' });
});

// Unified upload endpoint - handles both single and multiple images
router.post('/upload/images', authMiddleware, uploadImages, uploadImagesHandler);

// Serve uploaded images (public access for viewing)
router.get('/image/:filename', (req, res) => {
    try {
        const filename = req.params.filename;
        console.log(`[MEDIA ROUTES] Serving image: ${filename}`);
        
        // Construct the file path
        const imagePath = path.join(__dirname, '../assets/records', filename);
        
        // Check if file exists
        if (!fs.existsSync(imagePath)) {
            console.log(`[MEDIA ROUTES] Image not found: ${imagePath}`);
            return res.status(404).json({ error: 'Image not found' });
        }
        
        // Set appropriate headers for image serving
        const ext = path.extname(filename).toLowerCase();
        let contentType = 'image/jpeg'; // default
        
        switch (ext) {
            case '.png': contentType = 'image/png'; break;
            case '.gif': contentType = 'image/gif'; break;
            case '.webp': contentType = 'image/webp'; break;
            case '.bmp': contentType = 'image/bmp'; break;
            case '.tiff':
            case '.tif': contentType = 'image/tiff'; break;
            default: contentType = 'image/jpeg'; break;
        }
        
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
        
        // Send the file
        res.sendFile(imagePath);
        
    } catch (error) {
        console.error('[MEDIA ROUTES] Error serving image:', error);
        res.status(500).json({ error: 'Failed to serve image' });
    }
});

export default router;
