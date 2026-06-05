const jwt = require('jsonwebtoken');
const config = require('../config/config');

// Verify JWT token
const verifyToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    
    if (!token) {
        return res.status(403).json({ 
            success: false, 
            message: 'No token provided' 
        });
    }
    
    jwt.verify(token, config.jwt.secret, (err, decoded) => {
        if (err) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid or expired token' 
            });
        }
        
        req.userId = decoded.id;
        req.userRole = decoded.role;
        next();
    });
};

// Check if user is admin
const isAdmin = (req, res, next) => {
    if (req.userRole !== 'admin') {
        return res.status(403).json({ 
            success: false, 
            message: 'Admin access required' 
        });
    }
    next();
};

// Check if user is owner or admin
const isOwnerOrAdmin = (req, res, next) => {
    const resourceUserId = parseInt(req.params.userId || req.body.userId);
    
    if (req.userRole === 'admin' || req.userId === resourceUserId) {
        next();
    } else {
        return res.status(403).json({ 
            success: false, 
            message: 'Access denied' 
        });
    }
};

module.exports = {
    verifyToken,
    isAdmin,
    isOwnerOrAdmin
};
