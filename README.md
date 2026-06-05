# PortableCloud

A production-grade portable USB file management web application that runs entirely from a USB pendrive. Features a modern aerospace-inspired glassmorphism UI with complete file management capabilities, authentication, analytics, and backup systems.

## 🚀 Features

### Core Functionality
- **File Management**: Upload, download, rename, move, copy, and delete files
- **Folder Management**: Create nested folders, organize files hierarchically
- **Drag & Drop**: Intuitive drag-and-drop file uploads
- **Multi-File Upload**: Upload multiple files simultaneously
- **Search**: Instant search with filters for filename, extension, size, and date
- **File Preview**: Preview images, PDFs, text files, audio, and video files

### Authentication & Security
- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for secure password storage
- **Role Management**: Admin and User roles with different permissions
- **Rate Limiting**: Protection against brute force attacks
- **XSS Protection**: Input sanitization and output encoding
- **CSRF Protection**: Cross-site request forgery prevention
- **Secure Headers**: Helmet.js for HTTP security headers

### Dashboard & Analytics
- **Storage Statistics**: Track storage usage, available space, and limits
- **File Statistics**: Total files, folders, and file type distribution
- **Recent Activity**: View recent uploads, downloads, and file operations
- **Storage Analytics**: Category-wise storage breakdown
- **Largest Files**: Identify files consuming the most space
- **Most Accessed**: Track frequently downloaded files

### Backup System
- **Full Backup**: Complete system backup including database and files
- **Incremental Backup**: Backup only changed files
- **Backup Scheduler**: Automated backup scheduling
- **Restore Functionality**: Restore from backup archives
- **Backup History**: Track and manage backup versions

### User Interface
- **Aerospace-Inspired Design**: Premium modern glassmorphism theme
- **Dark/Light Mode**: Toggle between themes with persistent storage
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **File Explorer**: Grid and list views with breadcrumb navigation
- **Context Menus**: Right-click context menus for file operations
- **Toast Notifications**: Real-time feedback for user actions
- **Loading States**: Smooth loading animations and progress indicators

## 📋 Tech Stack

### Backend
- **Node.js**: JavaScript runtime
- **Express.js**: Web framework
- **SQLite**: Embedded database
- **Multer**: File upload handling
- **JWT**: Authentication tokens
- **bcryptjs**: Password hashing
- **Helmet**: Security headers
- **express-rate-limit**: Rate limiting
- **Archiver**: Backup creation
- **Morgan**: HTTP request logging

### Frontend
- **HTML5**: Markup
- **CSS3**: Styling with glassmorphism effects
- **Vanilla JavaScript**: Client-side functionality
- **Responsive Design**: Mobile-first approach

## 📁 Project Structure

```
PortableCloud/
├── backend/
│   ├── server.js                 # Main server file
│   ├── routes/                   # API routes
│   │   ├── auth.js              # Authentication routes
│   │   ├── files.js             # File management routes
│   │   ├── dashboard.js         # Dashboard routes
│   │   ├── search.js            # Search routes
│   │   └── backup.js            # Backup routes
│   ├── controllers/              # Business logic
│   │   ├── authController.js    # Authentication controller
│   │   ├── fileController.js    # File management controller
│   │   ├── dashboardController.js # Dashboard controller
│   │   ├── searchController.js  # Search controller
│   │   └── backupController.js  # Backup controller
│   ├── middleware/               # Middleware functions
│   │   ├── auth.js              # Authentication middleware
│   │   ├── security.js          # Security middleware
│   │   └── errorHandler.js      # Error handling
│   ├── database/                 # Database setup
│   │   ├── init.js              # Database initialization
│   │   └── db.js                # Database connection
│   ├── services/                 # Service layer
│   ├── uploads/                  # Uploaded files storage
│   ├── logs/                     # Application logs
│   ├── backups/                  # Backup archives
│   └── config/                   # Configuration files
│       └── config.js            # Application configuration
├── frontend/
│   ├── index.html                # Landing page
│   ├── login.html                # Login page
│   ├── register.html             # Registration page
│   ├── dashboard.html            # Main dashboard
│   ├── css/
│   │   └── style.css             # Main stylesheet
│   ├── js/
│   │   ├── auth.js               # Authentication logic
│   │   ├── dashboard.js          # Dashboard functionality
│   │   └── files.js              # File management logic
│   └── assets/                   # Static assets
├── database.db                   # SQLite database file
├── start.bat                     # Windows startup script
├── package.json                  # Node.js dependencies
└── README.md                     # This file
```

## 🛠️ Installation

### Prerequisites
- **Node.js** (v16.0.0 or higher)
- **Windows** operating system
- **USB drive** with sufficient storage space

### Setup Instructions

1. **Clone or Download** the PortableCloud folder to your USB drive

2. **Open Command Prompt** or PowerShell in the PortableCloud directory

3. **Install Dependencies**:
   ```bash
   npm install
   ```

4. **Initialize Database**:
   ```bash
   npm run init-db
   ```

5. **Start the Application**:
   - Double-click `start.bat` OR
   - Run `npm start` in command prompt

6. **Access the Application**:
   - Open your browser and navigate to `http://localhost:3000`
   - The start.bat script will automatically open the browser for you

## 🔑 Default Credentials

After first installation, use these default admin credentials:

- **Username**: `admin`
- **Password**: `admin123`

⚠️ **Important**: Change the default password immediately after first login!

## 💡 Usage

### First Steps

1. **Login** with the default admin credentials
2. **Change Password** in the Settings panel
3. **Create Users** (admin only) if needed
4. **Upload Files** using drag-and-drop or the upload button
5. **Organize Files** into folders
6. **Monitor Storage** using the dashboard analytics

### File Operations

- **Upload**: Drag files to the upload area or click the upload button
- **Download**: Click the download button in the file context menu
- **Rename**: Use the rename option in the context menu
- **Move**: Select move option and specify target folder
- **Delete**: Use the delete option (requires confirmation)
- **Search**: Use the search bar to find files by name, type, or date

### Dashboard Views

- **Dashboard**: Overview of storage and recent activity
- **My Files**: File explorer with all your files
- **Analytics**: Detailed storage and usage analytics
- **Activity**: Recent activity log
- **Settings**: Profile and security settings

## 🔧 Configuration

Configuration settings are located in `backend/config/config.js`:

```javascript
module.exports = {
    port: 3000,                    // Server port
    host: 'localhost',             // Server host
    jwt: {
        secret: 'your-secret-key', // JWT secret (change in production)
        expiresIn: '24h'           // Token expiration
    },
    upload: {
        maxFileSize: 100 * 1024 * 1024, // 100MB max file size
        allowedMimeTypes: [...]    // Allowed file types
    },
    storage: {
        defaultUserLimit: 10 * 1024 * 1024 * 1024, // 10GB per user
        adminLimit: 100 * 1024 * 1024 * 1024      // 100GB for admin
    }
};
```

## 🔒 Security Features

### Authentication
- JWT token-based authentication
- Secure password hashing with bcrypt
- Session management with token expiration
- Role-based access control (Admin/User)

### Protection
- Rate limiting to prevent brute force attacks
- XSS protection with input sanitization
- CSRF protection for state-changing requests
- SQL injection prevention with parameterized queries
- Secure HTTP headers with Helmet.js
- File type validation
- File size validation

### Best Practices
- Change default JWT secret in production
- Use strong passwords
- Regularly update dependencies
- Keep backups of important data
- Monitor activity logs

## 📊 Database Schema

### Users Table
- `id`: Primary key
- `username`: Unique username
- `email`: Unique email address
- `password`: Hashed password
- `role`: User role (admin/user)
- `storage_limit`: Maximum storage allowed
- `storage_used`: Current storage usage
- `created_at`: Account creation timestamp
- `last_login`: Last login timestamp
- `is_active`: Account status

### Files Table
- `id`: Primary key
- `user_id`: Owner user ID
- `filename`: Stored filename
- `original_name`: Original filename
- `file_path`: File system path
- `file_size`: File size in bytes
- `mime_type`: MIME type
- `folder_id`: Parent folder ID
- `is_folder`: Folder flag
- `parent_id`: Parent file/folder ID
- `download_count`: Download counter
- `created_at`: Upload timestamp
- `updated_at`: Last update timestamp

### Activity Logs Table
- `id`: Primary key
- `user_id`: User who performed action
- `action`: Action type
- `details`: Action details
- `ip_address`: IP address
- `user_agent`: Browser user agent
- `created_at`: Timestamp

### Backups Table
- `id`: Primary key
- `name`: Backup name
- `type`: Backup type (full/incremental)
- `file_path`: Backup file path
- `file_size`: Backup size
- `created_by`: User who created backup
- `created_at`: Creation timestamp
- `status`: Backup status

## 🔄 Backup & Restore

### Creating Backups

1. Login as admin
2. Navigate to Settings (if implemented) or use API
3. Select backup type (full/incremental)
4. Initiate backup
5. Wait for completion
6. Download backup archive

### Restoring Backups

1. Login as admin
2. Select backup from backup list
3. Click restore
4. Confirm restore operation
5. Wait for restore completion

### Backup Schedule

Backups can be scheduled using cron jobs or the built-in scheduler (configured in `config.js`).

## 🐛 Troubleshooting

### Server Won't Start
- Ensure Node.js is installed: `node --version`
- Check if port 3000 is available
- Verify all dependencies are installed: `npm install`
- Check database initialization: `npm run init-db`

### File Upload Fails
- Check file size limit (default: 100MB)
- Verify file type is allowed
- Ensure sufficient storage space
- Check file permissions

### Database Errors
- Ensure database.db file exists
- Run database initialization: `npm run init-db`
- Check file permissions on database.db
- Verify SQLite is working

### Login Issues
- Verify username and password
- Check if account is active
- Clear browser cookies and localStorage
- Reset password if needed

## 📝 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password
- `GET /api/auth/users` - Get all users (admin)
- `DELETE /api/auth/users/:userId` - Delete user (admin)

### Files
- `GET /api/files` - Get files
- `GET /api/files/folders` - Get folders
- `POST /api/files/upload` - Upload file
- `GET /api/files/download/:fileId` - Download file
- `DELETE /api/files/:fileId` - Delete file
- `PUT /api/files/:fileId/rename` - Rename file
- `PUT /api/files/:fileId/move` - Move file
- `GET /api/files/preview/:fileId` - Preview file
- `GET /api/files/:fileId/info` - Get file info
- `POST /api/files/folders` - Create folder
- `DELETE /api/files/folders/:folderId` - Delete folder

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/activity` - Get recent activity
- `GET /api/dashboard/analytics` - Get storage analytics
- `GET /api/dashboard/logs` - Get activity logs (admin)

### Search
- `GET /api/search` - Search files
- `POST /api/search/advanced` - Advanced search
- `GET /api/search/suggestions` - Get search suggestions

### Backup
- `POST /api/backup` - Create backup (admin)
- `GET /api/backup` - Get backups (admin)
- `GET /api/backup/download/:backupId` - Download backup (admin)
- `DELETE /api/backup/:backupId` - Delete backup (admin)
- `POST /api/backup/:backupId/restore` - Restore backup (admin)

## 🎨 Customization

### Theme Colors
Edit `frontend/css/style.css` to customize the color scheme:

```css
:root {
    --primary-dark: #0a0e27;
    --primary-blue: #1a237e;
    --electric-blue: #2962ff;
    --cyan: #00bcd4;
    /* ... more colors */
}
```

### Storage Limits
Modify in `backend/config/config.js`:

```javascript
storage: {
    defaultUserLimit: 10 * 1024 * 1024 * 1024, // 10GB
    adminLimit: 100 * 1024 * 1024 * 1024      // 100GB
}
```

### File Upload Limits
Adjust in `backend/config/config.js`:

```javascript
upload: {
    maxFileSize: 100 * 1024 * 1024, // 100MB
    allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        // ... more types
    ]
}
```

## 📄 License

MIT License - Feel free to use and modify for your needs.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📧 Support

For issues, questions, or suggestions, please create an issue in the repository.

## 🙏 Acknowledgments

- Built with modern web technologies
- Inspired by cloud storage platforms like Google Drive, Dropbox, and OneDrive
- Aerospace-inspired design theme for a premium look and feel

---

**PortableCloud** - Your Personal File Management System, Anywhere, Anytime.
