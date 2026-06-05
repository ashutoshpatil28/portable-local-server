const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const config = require('./config/config');

// Import middleware
const { rateLimiter, csp, xssProtection, sanitizeInput } = require('./middleware/security');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const fileRoutes = require('./routes/files');
const dashboardRoutes = require('./routes/dashboard');
const searchRoutes = require('./routes/search');
const backupRoutes = require('./routes/backup');

// Initialize Express app
const app = express();

// Ensure required directories exist
const dirs = [
    config.upload.uploadDir,
    config.backup.dir,
    config.logging.dir
];

dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Security middleware
app.use(helmet());
app.use(csp);
app.use(xssProtection);
app.use(rateLimiter);

// CORS
app.use(cors({
    origin: '*',
    credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Compression
app.use(compression());

// Logging
app.use(morgan('combined'));

// Input sanitization
app.use(sanitizeInput);

// Static files
app.use(express.static(path.join(__dirname, '../frontend')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/backup', backupRoutes);

// Serve frontend pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/register.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dashboard.html'));
});

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = config.port;
const HOST = config.host;

app.listen(PORT, HOST, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║                    Server Started Successfully                ║
║                                                               ║
║   Server: http://${HOST}:${PORT}                              ║
║   Uploads: ${config.upload.uploadDir}                         ║
║   Backups: ${config.backup.dir}                               ║
║   Database: ${config.database.path}                           ║
║                                                               ║
║   Server manager: Ashutosh Patil                              ║
║                                                               ║
║                                                               ║
║                                                               ║
║   Please change the default password after first login!       ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...');
    process.exit(0);
});

module.exports = app;
