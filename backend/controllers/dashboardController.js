const db = require('../database/db');

// Get dashboard statistics
const getDashboardStats = (req, res) => {
    const userId = req.userId;

    // Get total files
    db.get(
        `SELECT COUNT(*) as total_files FROM files WHERE user_id = ? AND is_folder = 0`,
        [userId],
        (err, fileResult) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching file statistics'
                });
            }

            // Get total folders
            db.get(
                `SELECT COUNT(*) as total_folders FROM files WHERE user_id = ? AND is_folder = 1`,
                [userId],
                (err, folderResult) => {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: 'Error fetching folder statistics'
                        });
                    }

                    // Get storage info
                    db.get(
                        `SELECT storage_limit, storage_used FROM users WHERE id = ?`,
                        [userId],
                        (err, storageResult) => {
                            if (err) {
                                return res.status(500).json({
                                    success: false,
                                    message: 'Error fetching storage information'
                                });
                            }

                            // Get recent uploads
                            db.all(
                                `SELECT * FROM files WHERE user_id = ? AND is_folder = 0 
                                 ORDER BY created_at DESC LIMIT 10`,
                                [userId],
                                (err, recentFiles) => {
                                    if (err) {
                                        return res.status(500).json({
                                            success: false,
                                            message: 'Error fetching recent files'
                                        });
                                    }

                                    // Get file type distribution
                                    db.all(
                                        `SELECT mime_type, COUNT(*) as count FROM files 
                                         WHERE user_id = ? AND is_folder = 0 
                                         GROUP BY mime_type`,
                                        [userId],
                                        (err, typeDistribution) => {
                                            if (err) {
                                                return res.status(500).json({
                                                    success: false,
                                                    message: 'Error fetching file type distribution'
                                                });
                                            }

                                            res.json({
                                                success: true,
                                                data: {
                                                    totalFiles: fileResult.total_files,
                                                    totalFolders: folderResult.total_folders,
                                                    storageLimit: storageResult.storage_limit,
                                                    storageUsed: storageResult.storage_used,
                                                    storageAvailable: storageResult.storage_limit - storageResult.storage_used,
                                                    storagePercentage: Math.round((storageResult.storage_used / storageResult.storage_limit) * 100),
                                                    recentFiles,
                                                    typeDistribution
                                                }
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        }
    );
};

// Get recent activity
const getRecentActivity = (req, res) => {
    const { limit = 20 } = req.query;

    db.all(
        `SELECT al.*, u.username 
         FROM activity_logs al 
         JOIN users u ON al.user_id = u.id 
         WHERE al.user_id = ? 
         ORDER BY al.created_at DESC 
         LIMIT ?`,
        [req.userId, limit],
        (err, activities) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching recent activity'
                });
            }

            res.json({
                success: true,
                data: activities
            });
        }
    );
};

// Get storage analytics
const getStorageAnalytics = (req, res) => {
    const userId = req.userId;

    // Get largest files
    db.all(
        `SELECT * FROM files WHERE user_id = ? AND is_folder = 0 
         ORDER BY file_size DESC LIMIT 10`,
        [userId],
        (err, largestFiles) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching largest files'
                });
            }

            // Get most accessed files
            db.all(
                `SELECT * FROM files WHERE user_id = ? AND is_folder = 0 
                 ORDER BY download_count DESC LIMIT 10`,
                [userId],
                (err, accessedFiles) => {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: 'Error fetching accessed files'
                        });
                    }

                    // Get storage by category
                    db.all(
                        `SELECT 
                            CASE 
                                WHEN mime_type LIKE 'image/%' THEN 'Images'
                                WHEN mime_type LIKE 'video/%' THEN 'Videos'
                                WHEN mime_type LIKE 'audio/%' THEN 'Audio'
                                WHEN mime_type LIKE 'application/pdf' THEN 'Documents'
                                WHEN mime_type LIKE 'text/%' THEN 'Text'
                                ELSE 'Other'
                            END as category,
                            SUM(file_size) as total_size,
                            COUNT(*) as file_count
                         FROM files 
                         WHERE user_id = ? AND is_folder = 0 
                         GROUP BY category`,
                        [userId],
                        (err, categoryStats) => {
                            if (err) {
                                return res.status(500).json({
                                    success: false,
                                    message: 'Error fetching category statistics'
                                });
                            }

                            res.json({
                                success: true,
                                data: {
                                    largestFiles,
                                    mostAccessedFiles: accessedFiles,
                                    categoryStats
                                }
                            });
                        }
                    );
                }
            );
        }
    );
};

// Get activity logs (admin only)
const getActivityLogs = (req, res) => {
    const { limit = 50, offset = 0, userId = null } = req.query;

    let query = `
        SELECT al.*, u.username 
        FROM activity_logs al 
        JOIN users u ON al.user_id = u.id
    `;
    const params = [];

    if (userId) {
        query += ' WHERE al.user_id = ?';
        params.push(userId);
    }

    query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    db.all(query, params, (err, logs) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error fetching activity logs'
            });
        }

        res.json({
            success: true,
            data: logs
        });
    });
};

module.exports = {
    getDashboardStats,
    getRecentActivity,
    getStorageAnalytics,
    getActivityLogs
};
