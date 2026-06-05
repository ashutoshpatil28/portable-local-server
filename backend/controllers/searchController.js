const db = require('../database/db');

// Search files and folders
const search = (req, res) => {
    const { query, type = 'all', sortBy = 'created_at', sortOrder = 'DESC' } = req.query;

    if (!query) {
        return res.status(400).json({
            success: false,
            message: 'Search query is required'
        });
    }

    let sql = `
        SELECT * FROM files 
        WHERE user_id = ? 
        AND (original_name LIKE ? OR filename LIKE ?)
    `;
    const params = [req.userId, `%${query}%`, `%${query}%`];

    // Filter by type
    if (type === 'files') {
        sql += ' AND is_folder = 0';
    } else if (type === 'folders') {
        sql += ' AND is_folder = 1';
    }

    sql += ` ORDER BY ${sortBy} ${sortOrder}`;

    db.all(sql, params, (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error searching files'
            });
        }

        res.json({
            success: true,
            data: results,
            count: results.length
        });
    });
};

// Advanced search with filters
const advancedSearch = (req, res) => {
    const { 
        filename, 
        extension, 
        minSize, 
        maxSize, 
        startDate, 
        endDate, 
        mimeType 
    } = req.query;

    let sql = `SELECT * FROM files WHERE user_id = ?`;
    const params = [req.userId];
    const conditions = [];

    if (filename) {
        conditions.push('(original_name LIKE ? OR filename LIKE ?)');
        params.push(`%${filename}%`, `%${filename}%`);
    }

    if (extension) {
        conditions.push('(original_name LIKE ? OR filename LIKE ?)');
        params.push(`%.${extension}`, `%.${extension}`);
    }

    if (minSize) {
        conditions.push('file_size >= ?');
        params.push(parseInt(minSize));
    }

    if (maxSize) {
        conditions.push('file_size <= ?');
        params.push(parseInt(maxSize));
    }

    if (startDate) {
        conditions.push('created_at >= ?');
        params.push(startDate);
    }

    if (endDate) {
        conditions.push('created_at <= ?');
        params.push(endDate);
    }

    if (mimeType) {
        conditions.push('mime_type LIKE ?');
        params.push(`%${mimeType}%`);
    }

    if (conditions.length > 0) {
        sql += ' AND ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC';

    db.all(sql, params, (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error performing advanced search'
            });
        }

        res.json({
            success: true,
            data: results,
            count: results.length
        });
    });
};

// Get search suggestions
const getSearchSuggestions = (req, res) => {
    const { query } = req.query;

    if (!query || query.length < 2) {
        return res.json({
            success: true,
            data: []
        });
    }

    db.all(
        `SELECT DISTINCT original_name FROM files 
         WHERE user_id = ? 
         AND (original_name LIKE ? OR filename LIKE ?) 
         LIMIT 10`,
        [req.userId, `${query}%`, `${query}%`],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Error fetching suggestions'
                });
            }

            const suggestions = results.map(r => r.original_name);
            res.json({
                success: true,
                data: suggestions
            });
        }
    );
};

module.exports = {
    search,
    advancedSearch,
    getSearchSuggestions
};
