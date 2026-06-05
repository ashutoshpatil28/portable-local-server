const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const { verifyToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const config = require('../config/config');
const { validateFileType, validateFileSize } = require('../middleware/security');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, config.upload.uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: config.upload.maxFileSize
    },
    fileFilter: (req, file, cb) => {
        if (config.upload.allowedMimeTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type'), false);
        }
    }
});

// All routes require authentication
router.use(verifyToken);

// File operations
router.get('/', fileController.getFiles);
router.get('/folders', fileController.getFolders);
router.post('/upload', upload.single('file'), fileController.uploadFile);
router.get('/download/:fileId', fileController.downloadFile);
router.delete('/:fileId', fileController.deleteFile);
router.put('/:fileId/rename', fileController.renameFile);
router.put('/:fileId/move', fileController.moveFile);
router.get('/preview/:fileId', fileController.getFilePreview);
router.get('/:fileId/info', fileController.getFileInfo);

// Folder operations
router.post('/folders', fileController.createFolder);
router.delete('/folders/:folderId', fileController.deleteFolder);

module.exports = router;
