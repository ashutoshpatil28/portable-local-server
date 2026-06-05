const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const db = require('../database/db');
const config = require('../config/config');

// Create backup
const createBackup = (req, res) => {
    const { type = 'full' } = req.body;
    const backupName = `backup_${type}_${Date.now()}.zip`;
    const backupPath = path.join(config.backup.dir, backupName);

    // Ensure backup directory exists
    if (!fs.existsSync(config.backup.dir)) {
        fs.mkdirSync(config.backup.dir, { recursive: true });
    }

    const output = fs.createWriteStream(backupPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
        const stats = fs.statSync(backupPath);

        // Save backup record
        db.run(
            `INSERT INTO backups (name, type, file_path, file_size, created_by, status) 
             VALUES (?, ?, ?, ?, ?, 'completed')`,
            [backupName, type, backupPath, stats.size, req.userId],
            function(err) {
                if (err) {
                    return res.status(500).json({
                        success: false,
                        message: 'Error saving backup record'
                    });
                }

                res.json({
                    success: true,
                    message: 'Backup created successfully',
                    data: {
                        id: this.lastID,
                        name: backupName,
                        type,
                        size: stats.size
                    }
                });
            }
        );
    });

    archive.on('error', (err) => {
        console.error('Archive error:', err);
        res.status(500).json({
            success: false,
            message: 'Error creating backup'
        });
    });

    archive.pipe(output);

    // Add database file
    const dbPath = path.join(__dirname, '../../database.db');
    if (fs.existsSync(dbPath)) {
        archive.file(dbPath, { name: 'database.db' });
    }

    // Add uploads if full backup
    if (type === 'full') {
        const uploadDir = config.upload.uploadDir;
        if (fs.existsSync(uploadDir)) {
            archive.directory(uploadDir, 'uploads');
        }
    }

    archive.finalize();
};

// Get all backups
const getBackups = (req, res) => {
    db.all(
        `SELECT b.*, u.username as created_by_username 
         FROM backups b 
         JOIN users u ON b.created_by = u.id 
         ORDER BY b.created_at DESC`,
        (err, backups) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching backups'
                });
            }

            res.json({
                success: true,
                data: backups
            });
        }
    );
};

// Download backup
const downloadBackup = (req, res) => {
    const { backupId } = req.params;

    db.get(
        `SELECT * FROM backups WHERE id = ?`,
        [backupId],
        (err, backup) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching backup'
                });
            }

            if (!backup) {
                return res.status(404).json({
                    success: false,
                    message: 'Backup not found'
                });
            }

            if (!fs.existsSync(backup.file_path)) {
                return res.status(404).json({
                    success: false,
                    message: 'Backup file not found'
                });
            }

            res.download(backup.file_path, backup.name);
        }
    );
};

// Delete backup
const deleteBackup = (req, res) => {
    const { backupId } = req.params;

    db.get(
        `SELECT * FROM backups WHERE id = ?`,
        [backupId],
        (err, backup) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching backup'
                });
            }

            if (!backup) {
                return res.status(404).json({
                    success: false,
                    message: 'Backup not found'
                });
            }

            // Delete file
            if (fs.existsSync(backup.file_path)) {
                fs.unlinkSync(backup.file_path);
            }

            // Delete record
            db.run(
                `DELETE FROM backups WHERE id = ?`,
                [backupId],
                (err) => {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: 'Error deleting backup'
                        });
                    }

                    res.json({
                        success: true,
                        message: 'Backup deleted successfully'
                    });
                }
            );
        }
    );
};

// Restore backup
const restoreBackup = (req, res) => {
    const { backupId } = req.params;

    db.get(
        `SELECT * FROM backups WHERE id = ?`,
        [backupId],
        (err, backup) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching backup'
                });
            }

            if (!backup) {
                return res.status(404).json({
                    success: false,
                    message: 'Backup not found'
                });
            }

            if (!fs.existsSync(backup.file_path)) {
                return res.status(404).json({
                    success: false,
                    message: 'Backup file not found'
                });
            }

            // For simplicity, we'll just return a message
            // In production, you'd implement proper restore logic
            res.json({
                success: true,
                message: 'Backup restore initiated. This feature requires manual implementation for safety.',
                data: {
                    backupId,
                    backupName: backup.name
                }
            });
        }
    );
};

module.exports = {
    createBackup,
    getBackups,
    downloadBackup,
    deleteBackup,
    restoreBackup
};
