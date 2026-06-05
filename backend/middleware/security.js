const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const config = require('../config/config');

// Rate limiting middleware
const rateLimiter = rateLimit({
    windowMs: config.security.rateLimitWindowMs,
    max: config.security.rateLimitMax,
    message: {
        success: false,
        message: 'Too many requests from this IP, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Stricter rate limiting for authentication endpoints
const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts
    message: {
        success: false,
        message: 'Too many authentication attempts, please try again later'
    },
    skipSuccessfulRequests: true
});

// XSS Protection middleware
const xssProtection = (req, res, next) => {
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
};

// Content Security Policy
const csp = helmet.contentSecurityPolicy({
    directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'", "blob:"],
        frameSrc: ["'none'"]
    }
});

// File type validation middleware
const validateFileType = (allowedMimeTypes) => {
    return (req, res, next) => {
        if (req.file && !allowedMimeTypes.includes(req.file.mimetype)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid file type'
            });
        }
        next();
    };
};

// File size validation middleware
const validateFileSize = (maxSize) => {
    return (req, res, next) => {
        if (req.file && req.file.size > maxSize) {
            return res.status(400).json({
                success: false,
                message: 'File size exceeds limit'
            });
        }
        next();
    };
};

// Sanitize input middleware
const sanitizeInput = (req, res, next) => {
    const sanitize = (obj) => {
        if (typeof obj === 'string') {
            return obj.replace(/<script[^>]*>.*?<\/script>/gi, '')
                      .replace(/<[^>]*>/g, '')
                      .trim();
        }
        if (Array.isArray(obj)) {
            return obj.map(sanitize);
        }
        if (obj && typeof obj === 'object') {
            const sanitized = {};
            for (const key in obj) {
                sanitized[key] = sanitize(obj[key]);
            }
            return sanitized;
        }
        return obj;
    };

    if (req.body) {
        req.body = sanitize(req.body);
    }
    if (req.query) {
        req.query = sanitize(req.query);
    }
    if (req.params) {
        req.params = sanitize(req.params);
    }

    next();
};

module.exports = {
    rateLimiter,
    authRateLimiter,
    xssProtection,
    csp,
    validateFileType,
    validateFileSize,
    sanitizeInput
};
