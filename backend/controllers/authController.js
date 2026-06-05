const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/db');
const config = require('../config/config');

// Register new user
const register = (req, res) => {
    const { username, email, password, role = 'user' } = req.body;

    // Validate input
    if (!username || !email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Username, email, and password are required'
        });
    }

    // Hash password
    bcrypt.hash(password, config.security.bcryptRounds, (err, hash) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error hashing password'
            });
        }

        // Insert user
        const storageLimit = role === 'admin' ? config.storage.adminLimit : config.storage.defaultUserLimit;
        
        db.run(
            `INSERT INTO users (username, email, password, role, storage_limit) VALUES (?, ?, ?, ?, ?)`,
            [username, email, hash, role, storageLimit],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint')) {
                        return res.status(409).json({
                            success: false,
                            message: 'Username or email already exists'
                        });
                    }
                    return res.status(500).json({
                        success: false,
                        message: 'Error creating user'
                    });
                }

                // Log activity
                logActivity(this.lastID, 'USER_REGISTERED', `New user registered: ${username}`, req.ip, req.get('user-agent'));

                res.status(201).json({
                    success: true,
                    message: 'User registered successfully',
                    data: {
                        id: this.lastID,
                        username,
                        email,
                        role
                    }
                });
            }
        );
    });
};

// Login user
const login = (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Username and password are required'
        });
    }

    db.get(
        `SELECT * FROM users WHERE username = ? OR email = ? AND is_active = 1`,
        [username, username],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching user'
                });
            }

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid credentials'
                });
            }

            // Compare password
            bcrypt.compare(password, user.password, (err, result) => {
                if (err) {
                    return res.status(500).json({
                        success: false,
                        message: 'Error comparing password'
                    });
                }

                if (!result) {
                    return res.status(401).json({
                        success: false,
                        message: 'Invalid credentials'
                    });
                }

                // Generate JWT token
                const token = jwt.sign(
                    { id: user.id, username: user.username, role: user.role },
                    config.jwt.secret,
                    { expiresIn: config.jwt.expiresIn }
                );

                // Update last login
                db.run(
                    `UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?`,
                    [user.id]
                );

                // Log activity
                logActivity(user.id, 'USER_LOGIN', 'User logged in', req.ip, req.get('user-agent'));

                res.json({
                    success: true,
                    message: 'Login successful',
                    data: {
                        token,
                        user: {
                            id: user.id,
                            username: user.username,
                            email: user.email,
                            role: user.role,
                            storageLimit: user.storage_limit,
                            storageUsed: user.storage_used
                        }
                    }
                });
            });
        }
    );
};

// Get current user
const getCurrentUser = (req, res) => {
    db.get(
        `SELECT id, username, email, role, storage_limit, storage_used, created_at, last_login FROM users WHERE id = ?`,
        [req.userId],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching user'
                });
            }

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            res.json({
                success: true,
                data: user
            });
        }
    );
};

// Update user profile
const updateProfile = (req, res) => {
    const { email } = req.body;

    db.run(
        `UPDATE users SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [email, req.userId],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error updating profile'
                });
            }

            logActivity(req.userId, 'PROFILE_UPDATED', 'User profile updated', req.ip, req.get('user-agent'));

            res.json({
                success: true,
                message: 'Profile updated successfully'
            });
        }
    );
};

// Change password
const changePassword = (req, res) => {
    const { currentPassword, newPassword } = req.body;

    db.get(
        `SELECT password FROM users WHERE id = ?`,
        [req.userId],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching user'
                });
            }

            bcrypt.compare(currentPassword, user.password, (err, result) => {
                if (err || !result) {
                    return res.status(401).json({
                        success: false,
                        message: 'Current password is incorrect'
                    });
                }

                bcrypt.hash(newPassword, config.security.bcryptRounds, (err, hash) => {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: 'Error hashing password'
                        });
                    }

                    db.run(
                        `UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
                        [hash, req.userId],
                        (err) => {
                            if (err) {
                                return res.status(500).json({
                                    success: false,
                                    message: 'Error updating password'
                                });
                            }

                            logActivity(req.userId, 'PASSWORD_CHANGED', 'User password changed', req.ip, req.get('user-agent'));

                            res.json({
                                success: true,
                                message: 'Password changed successfully'
                            });
                        }
                    );
                });
            });
        }
    );
};

// Get all users (admin only)
const getAllUsers = (req, res) => {
    db.all(
        `SELECT id, username, email, role, storage_limit, storage_used, created_at, last_login, is_active FROM users`,
        (err, users) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching users'
                });
            }

            res.json({
                success: true,
                data: users
            });
        }
    );
};

// Delete user (admin only)
const deleteUser = (req, res) => {
    const { userId } = req.params;

    db.run(
        `UPDATE users SET is_active = 0 WHERE id = ?`,
        [userId],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error deleting user'
                });
            }

            logActivity(req.userId, 'USER_DELETED', `User deleted: ${userId}`, req.ip, req.get('user-agent'));

            res.json({
                success: true,
                message: 'User deleted successfully'
            });
        }
    );
};

// Helper function to log activity
function logActivity(userId, action, details, ipAddress, userAgent) {
    db.run(
        `INSERT INTO activity_logs (user_id, action, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)`,
        [userId, action, details, ipAddress, userAgent],
        (err) => {
            if (err) console.error('Error logging activity:', err.message);
        }
    );
}

module.exports = {
    register,
    login,
    getCurrentUser,
    updateProfile,
    changePassword,
    getAllUsers,
    deleteUser
};
