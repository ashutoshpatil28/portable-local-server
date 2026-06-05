const fs = require('fs');
const path = require('path');
const db = require('../database/db');
const config = require('../config/config');
const mime = require('mime-types');

// Get all files for a user
const getFiles = (req, res) => {
    const { folderId = null, sortBy = 'created_at', sortOrder = 'DESC', search = '' } = req.query;

    let query = `
        SELECT f.*, 
               (SELECT COUNT(*) FROM files WHERE parent_id = f.id) as child_count
        FROM files f 
        WHERE f.user_id = ? AND f.is_folder = 0
    `;
    const params = [req.userId];

    if (folderId) {
        query += ' AND f.parent_id = ?';
        params.push(folderId);
    } else {
        query += ' AND f.parent_id IS NULL';
    }

    if (search) {
        query += ' AND (f.original_name LIKE ? OR f.filename LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY f.${sortBy} ${sortOrder}`;

    db.all(query, params, (err, files) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error fetching files'
            });
        }

        res.json({
            success: true,
            data: files
        });
    });
};

// Get all folders for a user
const getFolders = (req, res) => {
    const { parentId = null } = req.query;

    let query = `
        SELECT f.*, 
               (SELECT COUNT(*) FROM files WHERE parent_id = f.id) as child_count
        FROM files f 
        WHERE f.user_id = ? AND f.is_folder = 1
    `;
    const params = [req.userId];

    if (parentId) {
        query += ' AND f.parent_id = ?';
        params.push(parentId);
    } else {
        query += ' AND f.parent_id IS NULL';
    }

    query += ' ORDER BY f.original_name ASC';

    db.all(query, params, (err, folders) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error fetching folders'
            });
        }

        res.json({
            success: true,
            data: folders
        });
    });
};

// Upload file
const uploadFile = (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'No file uploaded'
        });
    }

    const { folderId = null } = req.body;
    const file = req.file;

    // Check user storage
    db.get(
        `SELECT storage_limit, storage_used FROM users WHERE id = ?`,
        [req.userId],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error checking storage'
                });
            }

            if (user.storage_used + file.size > user.storage_limit) {
                // Delete uploaded file
                fs.unlinkSync(file.path);
                return res.status(400).json({
                    success: false,
                    message: 'Storage limit exceeded'
                });
            }

            // Insert file record
            db.run(
                `INSERT INTO files (user_id, filename, original_name, file_path, file_size, mime_type, parent_id, is_folder) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
                [req.userId, file.filename, file.originalname, file.path, file.size, file.mimetype, folderId],
                function(err) {
                    if (err) {
                        // Delete uploaded file on error
                        fs.unlinkSync(file.path);
                        return res.status(500).json({
                            success: false,
                            message: 'Error saving file record'
                        });
                    }

                    // Update user storage
                    db.run(
                        `UPDATE users SET storage_used = storage_used + ? WHERE id = ?`,
                        [file.size, req.userId]
                    );

                    // Log activity
                    logActivity(req.userId, 'FILE_UPLOADED', `File uploaded: ${file.originalname}`, req.ip, req.get('user-agent'));

                    res.json({
                        success: true,
                        message: 'File uploaded successfully',
                        data: {
                            id: this.lastID,
                            filename: file.filename,
                            originalName: file.originalname,
                            size: file.size,
                            mimeType: file.mimetype
                        }
                    });
                }
            );
        }
    );
};

// Download file
const downloadFile = (req, res) => {
    const { fileId } = req.params;

    db.get(
        `SELECT * FROM files WHERE id = ? AND user_id = ?`,
        [fileId, req.userId],
        (err, file) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching file'
                });
            }

            if (!file) {
                return res.status(404).json({
                    success: false,
                    message: 'File not found'
                });
            }

            // Update download count
            db.run(
                `UPDATE files SET download_count = download_count + 1 WHERE id = ?`,
                [fileId]
            );

            // Log activity
            logActivity(req.userId, 'FILE_DOWNLOADED', `File downloaded: ${file.original_name}`, req.ip, req.get('user-agent'));

            // Send file
            res.download(file.file_path, file.original_name);
        }
    );
};

// Delete file
const deleteFile = (req, res) => {
    const { fileId } = req.params;

    db.get(
        `SELECT * FROM files WHERE id = ? AND user_id = ?`,
        [fileId, req.userId],
        (err, file) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching file'
                });
            }

            if (!file) {
                return res.status(404).json({
                    success: false,
                    message: 'File not found'
                });
            }

            // Delete physical file
            if (fs.existsSync(file.file_path)) {
                fs.unlinkSync(file.file_path);
            }

            // Delete from database
            db.run(
                `DELETE FROM files WHERE id = ?`,
                [fileId],
                function(err) {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: 'Error deleting file'
                        });
                    }

                    // Update user storage
                    db.run(
                        `UPDATE users SET storage_used = storage_used - ? WHERE id = ?`,
                        [file.file_size, req.userId]
                    );

                    // Log activity
                    logActivity(req.userId, 'FILE_DELETED', `File deleted: ${file.original_name}`, req.ip, req.get('user-agent'));

                    res.json({
                        success: true,
                        message: 'File deleted successfully'
                    });
                }
            );
        }
    );
};

// Rename file
const renameFile = (req, res) => {
    const { fileId } = req.params;
    const { newName } = req.body;

    if (!newName) {
        return res.status(400).json({
            success: false,
            message: 'New name is required'
        });
    }

    db.run(
        `UPDATE files SET original_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`,
        [newName, fileId, req.userId],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error renaming file'
                });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'File not found'
                });
            }

            // Log activity
            logActivity(req.userId, 'FILE_RENAMED', `File renamed to: ${newName}`, req.ip, req.get('user-agent'));

            res.json({
                success: true,
                message: 'File renamed successfully'
            });
        }
    );
};

// Move file
const moveFile = (req, res) => {
    const { fileId } = req.params;
    const { targetFolderId } = req.body;

    db.run(
        `UPDATE files SET parent_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`,
        [targetFolderId || null, fileId, req.userId],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error moving file'
                });
            }

            // Log activity
            logActivity(req.userId, 'FILE_MOVED', `File moved to folder: ${targetFolderId || 'root'}`, req.ip, req.get('user-agent'));

            res.json({
                success: true,
                message: 'File moved successfully'
            });
        }
    );
};

// Create folder
const createFolder = (req, res) => {
    const { name, parentId = null } = req.body;

    if (!name) {
        return res.status(400).json({
            success: false,
            message: 'Folder name is required'
        });
    }

    const filename = `folder_${Date.now()}`;

    db.run(
        `INSERT INTO files (user_id, filename, original_name, file_path, file_size, mime_type, parent_id, is_folder) 
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [req.userId, filename, name, '', 0, 'folder', parentId],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error creating folder'
                });
            }

            // Log activity
            logActivity(req.userId, 'FOLDER_CREATED', `Folder created: ${name}`, req.ip, req.get('user-agent'));

            res.json({
                success: true,
                message: 'Folder created successfully',
                data: {
                    id: this.lastID,
                    name,
                    parentId
                }
            });
        }
    );
};

// Delete folder
const deleteFolder = (req, res) => {
    const { folderId } = req.params;

    // Check if folder has contents
    db.get(
        `SELECT COUNT(*) as count FROM files WHERE parent_id = ?`,
        [folderId],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error checking folder contents'
                });
            }

            if (result.count > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Folder is not empty'
                });
            }

            // Delete folder
            db.run(
                `DELETE FROM files WHERE id = ? AND user_id = ? AND is_folder = 1`,
                [folderId, req.userId],
                function(err) {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: 'Error deleting folder'
                        });
                    }

                    if (this.changes === 0) {
                        return res.status(404).json({
                            success: false,
                            message: 'Folder not found'
                        });
                    }

                    // Log activity
                    logActivity(req.userId, 'FOLDER_DELETED', `Folder deleted: ${folderId}`, req.ip, req.get('user-agent'));

                    res.json({
                        success: true,
                        message: 'Folder deleted successfully'
                    });
                }
            );
        }
    );
};

// Get file preview
const getFilePreview = (req, res) => {
    const { fileId } = req.params;

    db.get(
        `SELECT * FROM files WHERE id = ? AND user_id = ?`,
        [fileId, req.userId],
        (err, file) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching file'
                });
            }

            if (!file) {
                return res.status(404).json({
                    success: false,
                    message: 'File not found'
                });
            }

            // Check if file is previewable
            const previewableTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain'];
            
            if (!previewableTypes.includes(file.mime_type)) {
                return res.status(400).json({
                    success: false,
                    message: 'File type not supported for preview'
                });
            }

            // Send file for preview
            res.sendFile(file.file_path);
        }
    );
};

// Get file info
const getFileInfo = (req, res) => {
    const { fileId } = req.params;

    db.get(
        `SELECT * FROM files WHERE id = ? AND user_id = ?`,
        [fileId, req.userId],
        (err, file) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching file'
                });
            }

            if (!file) {
                return res.status(404).json({
                    success: false,
                    message: 'File not found'
                });
            }

            res.json({
                success: true,
                data: file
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
    getFiles,
    getFolders,
    uploadFile,
    downloadFile,
    deleteFile,
    renameFile,
    moveFile,
    createFolder,
    deleteFolder,
    getFilePreview,
    getFileInfo
};
