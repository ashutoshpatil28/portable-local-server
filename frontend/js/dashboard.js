// Dashboard functionality
let currentView = 'dashboard';
let selectedFile = null;

// Initialize dashboard
async function initDashboard() {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user) {
        document.getElementById('userDisplay').textContent = user.username;
    }
    
    // Load dashboard stats
    await loadDashboardStats();
    
    // Setup navigation
    setupNavigation();
    
    // Setup theme toggle
    setupThemeToggle();
    
    // Setup logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Setup settings forms
    setupSettingsForms();
}

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/dashboard/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const stats = data.data;
            
            document.getElementById('totalFiles').textContent = stats.totalFiles;
            document.getElementById('totalFolders').textContent = stats.totalFolders;
            document.getElementById('storageUsedStat').textContent = formatBytes(stats.storageUsed);
            document.getElementById('storageAvailable').textContent = formatBytes(stats.storageAvailable);
            
            // Update storage bar
            const percentage = stats.storagePercentage;
            document.getElementById('storageFill').style.width = `${percentage}%`;
            document.getElementById('storageUsed').textContent = formatBytes(stats.storageUsed);
            document.getElementById('storageTotal').textContent = formatBytes(stats.storageLimit);
            
            // Load recent files
            loadRecentFiles(stats.recentFiles);
        }
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

// Load recent files
function loadRecentFiles(files) {
    const container = document.getElementById('recentFiles');
    if (!container) return;
    
    if (files.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">No recent uploads</p>';
        return;
    }
    
    container.innerHTML = files.map(file => `
        <div class="activity-item">
            <span class="activity-icon">${getFileIcon(file.mime_type)}</span>
            <div class="activity-content">
                <div class="activity-action">${file.original_name}</div>
                <div class="activity-time">${formatBytes(file.file_size)} • ${formatDate(file.created_at)}</div>
            </div>
        </div>
    `).join('');
}

// Setup navigation
function setupNavigation() {
    const links = document.querySelectorAll('.sidebar-link');
    
    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active class from all links
            links.forEach(l => l.classList.remove('active'));
            
            // Add active class to clicked link
            link.classList.add('active');
            
            // Switch view
            const view = link.dataset.view;
            switchView(view);
        });
    });
}

// Switch view
function switchView(view) {
    currentView = view;
    
    // Hide all views
    document.querySelectorAll('.view-content').forEach(v => v.style.display = 'none');
    
    // Show selected view
    const viewElement = document.getElementById(`${view}View`);
    if (viewElement) {
        viewElement.style.display = 'block';
    }
    
    // Update page title
    const titles = {
        dashboard: 'Dashboard',
        files: 'My Files',
        analytics: 'Analytics',
        activity: 'Activity',
        settings: 'Settings'
    };
    document.getElementById('pageTitle').textContent = titles[view] || 'Dashboard';
    
    // Load view-specific data
    if (view === 'analytics') {
        loadAnalytics();
    } else if (view === 'activity') {
        loadActivity();
    } else if (view === 'files') {
        loadFiles();
    }
}

// Load analytics
async function loadAnalytics() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/dashboard/analytics', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const analytics = data.data;
            
            // Load category stats
            loadCategoryStats(analytics.categoryStats);
            
            // Load largest files
            loadLargestFiles(analytics.largestFiles);
            
            // Load accessed files
            loadAccessedFiles(analytics.mostAccessedFiles);
        }
    } catch (error) {
        console.error('Error loading analytics:', error);
    }
}

// Load category stats
function loadCategoryStats(stats) {
    const container = document.getElementById('categoryStats');
    if (!container) return;
    
    if (stats.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">No data available</p>';
        return;
    }
    
    container.innerHTML = stats.map(stat => `
        <div style="margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                <span>${stat.category}</span>
                <span>${formatBytes(stat.total_size)} (${stat.file_count} files)</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${Math.min(stat.file_count * 10, 100)}%"></div>
            </div>
        </div>
    `).join('');
}

// Load largest files
function loadLargestFiles(files) {
    const container = document.getElementById('largestFiles');
    if (!container) return;
    
    if (files.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">No files</p>';
        return;
    }
    
    container.innerHTML = files.map(file => `
        <div class="activity-item">
            <span class="activity-icon">${getFileIcon(file.mime_type)}</span>
            <div class="activity-content">
                <div class="activity-action">${file.original_name}</div>
                <div class="activity-time">${formatBytes(file.file_size)}</div>
            </div>
        </div>
    `).join('');
}

// Load accessed files
function loadAccessedFiles(files) {
    const container = document.getElementById('accessedFiles');
    if (!container) return;
    
    if (files.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">No files</p>';
        return;
    }
    
    container.innerHTML = files.map(file => `
        <div class="activity-item">
            <span class="activity-icon">${getFileIcon(file.mime_type)}</span>
            <div class="activity-content">
                <div class="activity-action">${file.original_name}</div>
                <div class="activity-time">${file.download_count} downloads</div>
            </div>
        </div>
    `).join('');
}

// Load activity
async function loadActivity() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/dashboard/activity?limit=20', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadActivityFeed(data.data);
        }
    } catch (error) {
        console.error('Error loading activity:', error);
    }
}

// Load activity feed
function loadActivityFeed(activities) {
    const container = document.getElementById('activityFeed');
    if (!container) return;
    
    if (activities.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">No recent activity</p>';
        return;
    }
    
    container.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <span class="activity-icon">📝</span>
            <div class="activity-content">
                <div class="activity-action">${activity.action}</div>
                <div class="activity-time">${activity.details} • ${formatDate(activity.created_at)}</div>
            </div>
        </div>
    `).join('');
}

// Setup settings forms
function setupSettingsForms() {
    // Profile form
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) {
            document.getElementById('profileEmail').value = user.email;
        }
        
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('profileEmail').value;
            
            const result = await updateProfile(email);
            if (result.success) {
                showToast('Profile updated successfully', 'success');
                user.email = email;
                localStorage.setItem('user', JSON.stringify(user));
            } else {
                showToast(result.message, 'error');
            }
        });
    }
    
    // Password form
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;
            const confirmNewPassword = document.getElementById('confirmNewPassword').value;
            
            if (newPassword !== confirmNewPassword) {
                showToast('Passwords do not match', 'error');
                return;
            }
            
            if (newPassword.length < 6) {
                showToast('Password must be at least 6 characters', 'error');
                return;
            }
            
            const result = await changePassword(currentPassword, newPassword);
            if (result.success) {
                showToast('Password changed successfully', 'success');
                passwordForm.reset();
            } else {
                showToast(result.message, 'error');
            }
        });
    }
}

// Setup theme toggle
function setupThemeToggle() {
    const toggle = document.getElementById('themeToggle');
    if (!toggle) return;
    
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.body.setAttribute('data-theme', savedTheme);
    toggle.innerHTML = savedTheme === 'dark' ? '🌙' : '☀️';
    
    toggle.addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        toggle.innerHTML = newTheme === 'dark' ? '🌙' : '☀️';
    });
}

// Utility functions
function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minutes ago`;
    if (hours < 24) return `${hours} hours ago`;
    if (days < 7) return `${days} days ago`;
    
    return date.toLocaleDateString();
}

function getFileIcon(mimeType) {
    if (!mimeType) return '📄';
    
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎬';
    if (mimeType.startsWith('audio/')) return '🎵';
    if (mimeType.includes('pdf')) return '📕';
    if (mimeType.includes('word')) return '📘';
    if (mimeType.includes('excel')) return '📗';
    if (mimeType.includes('powerpoint')) return '📙';
    if (mimeType.includes('zip')) return '📦';
    
    return '📄';
}

// Initialize on page load
if (window.location.pathname.includes('dashboard.html')) {
    initDashboard();
}
