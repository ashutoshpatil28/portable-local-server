const path = require('path');

module.exports = {
    // Server Configuration
    port: process.env.PORT || 3000,
    host: process.env.HOST || 'localhost',
    
    // Database Configuration
    database: {
        path: path.join(__dirname, '../../database.db')
    },
    
    // JWT Configuration
    jwt: {
        secret: process.env.JWT_SECRET || 'portablecloud-secret-key-change-in-production',
        expiresIn: '24h'
    },
    
    // Upload Configuration
    upload: {
        maxFileSize: 100 * 1024 * 1024, // 100MB
        allowedMimeTypes: [
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
            'application/pdf',
            'text/plain',
            'text/markdown',
            'application/zip',
            'application/x-zip-compressed',
            'audio/mpeg',
            'audio/wav',
            'video/mp4',
            'video/quicktime',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        ],
        uploadDir: path.join(__dirname, '../uploads')
    },
    
    // Storage Configuration
    storage: {
        defaultUserLimit: 10 * 1024 * 1024 * 1024, // 10GB
        adminLimit: 100 * 1024 * 1024 * 1024 // 100GB
    },
    
    // Security Configuration
    security: {
        rateLimitWindowMs: 15 * 60 * 1000, // 15 minutes
        rateLimitMax: 100, // limit each IP to 100 requests per windowMs
        bcryptRounds: 10
    },
    
    // Backup Configuration
    backup: {
        dir: path.join(__dirname, '../backups'),
        schedule: '0 2 * * *', // Daily at 2 AM
        retentionDays: 30
    },
    
    // Logging Configuration
    logging: {
        dir: path.join(__dirname, '../logs'),
        level: 'info'
    }
};
