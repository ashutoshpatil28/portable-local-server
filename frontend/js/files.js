// File management functionality
let currentFolderId = null;
let folderPath = [];

// Load files and folders
async function loadFiles() {
    try {
        const token = localStorage.getItem('token');
        
        // Load folders
        const foldersResponse = await fetch(`/api/files/folders?parentId=${currentFolderId || ''}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const foldersData = await foldersResponse.json();
        
        // Load files
        const filesResponse = await fetch(`/api/files?folderId=${currentFolderId || ''}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const filesData = await filesResponse.json();
        
        if (foldersData.success && filesData.success) {
            displayContent(foldersData.data, filesData.data);
            updateBreadcrumb();
        }
    } catch (error) {
        console.error('Error loading files:', error);
    }
}

// Display files and folders
function displayContent(folders, files) {
    const container = document.getElementById('fileGrid');
    if (!container) return;
    
    if (folders.length === 0 && files.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1 / -1; text-align: center; padding: 2rem;">No files or folders</p>';
        return;
    }
    
    let html = '';
    
    // Display folders first
    folders.forEach(folder => {
        html += `
            <div class="file-card glass-card" data-file-id="${folder.id}" data-file-name="${folder.original_name}" data-is-folder="true" ondblclick="openFolder(${folder.id}, '${folder.original_name}')">
                <div class="file-actions">
                    <button class="file-action-btn" onclick="showContextMenu(event, ${folder.id}, '${folder.original_name}', true)">⋮</button>
                </div>
                <div class="file-icon">📁</div>
                <div class="file-name">${folder.original_name}</div>
                <div class="file-info">${folder.child_count || 0} items</div>
            </div>
        `;
    });
    
    // Display files
    files.forEach(file => {
        html += `
            <div class="file-card glass-card" data-file-id="${file.id}" data-file-name="${file.original_name}" data-is-folder="false" ondblclick="openFile(${file.id}, '${file.original_name}')">
                <div class="file-actions">
                    <button class="file-action-btn" onclick="showContextMenu(event, ${file.id}, '${file.original_name}', false)">⋮</button>
                </div>
                <div class="file-icon">${getFileIcon(file.mime_type)}</div>
                <div class="file-name">${file.original_name}</div>
                <div class="file-info">${formatBytes(file.file_size)}</div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Open folder (navigate into it)
function openFolder(folderId, folderName) {
    currentFolderId = folderId;
    folderPath.push({ id: folderId, name: folderName });
    loadFiles();
}

// Navigate back
function navigateBack() {
    if (folderPath.length > 0) {
        folderPath.pop();
        if (folderPath.length > 0) {
            currentFolderId = folderPath[folderPath.length - 1].id;
        } else {
            currentFolderId = null;
        }
        loadFiles();
    }
}

// Navigate to root
function navigateToRoot() {
    currentFolderId = null;
    folderPath = [];
    loadFiles();
}

// Update breadcrumb
function updateBreadcrumb() {
    const breadcrumb = document.getElementById('breadcrumb');
    if (!breadcrumb) return;
    
    if (folderPath.length === 0) {
        breadcrumb.innerHTML = '<span class="breadcrumb-item active">Root</span>';
        return;
    }
    
    let html = '<span class="breadcrumb-item" onclick="navigateToRoot()">Root</span>';
    
    folderPath.forEach((folder, index) => {
        if (index === folderPath.length - 1) {
            html += ` <span class="breadcrumb-separator">/</span> <span class="breadcrumb-item active">${folder.name}</span>`;
        } else {
            html += ` <span class="breadcrumb-separator">/</span> <span class="breadcrumb-item" onclick="navigateToLevel(${index})">${folder.name}</span>`;
        }
    });
    
    breadcrumb.innerHTML = html;
}

// Navigate to specific level in breadcrumb
function navigateToLevel(level) {
    folderPath = folderPath.slice(0, level + 1);
    currentFolderId = folderPath[level].id;
    loadFiles();
}

// Create folder
async function createFolder() {
    const folderName = prompt('Enter folder name:');
    if (!folderName) return;
    
    const token = localStorage.getItem('token');
    const response = await fetch('/api/files/folders', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
            name: folderName, 
            parentId: currentFolderId 
        })
    });
    
    const data = await response.json();
    
    if (data.success) {
        showToast('Folder created successfully', 'success');
        loadFiles();
    } else {
        showToast(data.message, 'error');
    }
}

// Open file (double-click)
function openFile(fileId, fileName) {
    const token = localStorage.getItem('token');
    window.open(`/api/files/download/${fileId}?token=${token}`, '_blank');
}

// Setup file upload
function setupFileUpload() {
    const uploadArea = document.getElementById('uploadArea');
    const modalUploadArea = document.getElementById('modalUploadArea');
    const fileInput = document.getElementById('fileInput');
    const modalFileInput = document.getElementById('modalFileInput');
    const uploadBtn = document.getElementById('uploadBtn');
    const uploadModal = document.getElementById('uploadModal');
    const closeUploadModal = document.getElementById('closeUploadModal');
    
    // Upload button
    if (uploadBtn) {
        uploadBtn.addEventListener('click', () => {
            uploadModal.classList.add('active');
        });
    }
    
    // Close modal
    if (closeUploadModal) {
        closeUploadModal.addEventListener('click', () => {
            uploadModal.classList.remove('active');
        });
    }
    
    // Upload area click
    if (uploadArea) {
        uploadArea.addEventListener('click', () => fileInput.click());
    }
    
    if (modalUploadArea) {
        modalUploadArea.addEventListener('click', () => modalFileInput.click());
    }
    
    // File input change
    if (fileInput) {
        fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
    }
    
    if (modalFileInput) {
        modalFileInput.addEventListener('change', (e) => handleFiles(e.target.files));
    }
    
    // Drag and drop
    if (uploadArea) {
        setupDragAndDrop(uploadArea, fileInput);
    }
    
    if (modalUploadArea) {
        setupDragAndDrop(modalUploadArea, modalFileInput);
    }
}

// Setup drag and drop
function setupDragAndDrop(area, input) {
    area.addEventListener('dragover', (e) => {
        e.preventDefault();
        area.classList.add('dragover');
    });
    
    area.addEventListener('dragleave', () => {
        area.classList.remove('dragover');
    });
    
    area.addEventListener('drop', (e) => {
        e.preventDefault();
        area.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleFiles(files);
    });
}

// Handle files
async function handleFiles(files) {
    const token = localStorage.getItem('token');
    
    for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        if (currentFolderId) {
            formData.append('folderId', currentFolderId);
        }
        
        try {
            const response = await fetch('/api/files/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            const data = await response.json();
            
            if (data.success) {
                showToast(`Uploaded: ${file.name}`, 'success');
            } else {
                showToast(`Failed to upload: ${file.name}`, 'error');
            }
        } catch (error) {
            console.error('Upload error:', error);
            showToast(`Failed to upload: ${file.name}`, 'error');
        }
    }
    
    // Reload files
    loadFiles();
    loadDashboardStats();
}

// Show context menu
function showContextMenu(event, fileId, fileName, isFolder = false) {
    event.stopPropagation();
    selectedFile = { id: fileId, name: fileName, isFolder };
    
    const contextMenu = document.getElementById('contextMenu');
    contextMenu.classList.add('active');
    
    // Position menu
    const rect = event.target.getBoundingClientRect();
    contextMenu.style.top = `${rect.bottom + 10}px`;
    contextMenu.style.left = `${rect.left}px`;
    
    // Show/hide folder-specific options
    const deleteFolderBtn = document.getElementById('deleteFolderBtn');
    if (deleteFolderBtn) {
        deleteFolderBtn.style.display = isFolder ? 'block' : 'none';
    }
}

// Setup context menu actions
function setupContextMenu() {
    const contextMenu = document.getElementById('contextMenu');
    
    // Close menu when clicking outside
    document.addEventListener('click', () => {
        contextMenu.classList.remove('active');
    });
    
    // Download
    document.getElementById('downloadFileBtn').addEventListener('click', async () => {
        if (!selectedFile) return;
        
        const token = localStorage.getItem('token');
        window.location.href = `/api/files/download/${selectedFile.id}?token=${token}`;
        contextMenu.classList.remove('active');
    });
    
    // Rename
    document.getElementById('renameFileBtn').addEventListener('click', async () => {
        if (!selectedFile) return;
        
        const newName = prompt('Enter new name:', selectedFile.name);
        if (!newName) return;
        
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/files/${selectedFile.id}/rename`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ newName })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('File renamed successfully', 'success');
            loadFiles();
        } else {
            showToast(data.message, 'error');
        }
        
        contextMenu.classList.remove('active');
    });
    
    // Move
    document.getElementById('moveFileBtn').addEventListener('click', async () => {
        if (!selectedFile) return;
        
        const targetFolderId = prompt('Enter target folder ID (leave empty for root):', '');
        
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/files/${selectedFile.id}/move`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ targetFolderId: targetFolderId || null })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('File moved successfully', 'success');
            loadFiles();
        } else {
            showToast(data.message, 'error');
        }
        
        contextMenu.classList.remove('active');
    });
    
    // Delete
    document.getElementById('deleteFileBtn').addEventListener('click', async () => {
        if (!selectedFile) return;
        
        if (!confirm(`Are you sure you want to delete "${selectedFile.name}"?`)) return;
        
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/files/${selectedFile.id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('File deleted successfully', 'success');
            loadFiles();
            loadDashboardStats();
        } else {
            showToast(data.message, 'error');
        }
        
        contextMenu.classList.remove('active');
    });
    
    // Delete folder
    const deleteFolderBtn = document.getElementById('deleteFolderBtn');
    if (deleteFolderBtn) {
        deleteFolderBtn.addEventListener('click', async () => {
            if (!selectedFile || !selectedFile.isFolder) return;
            
            if (!confirm(`Are you sure you want to delete folder "${selectedFile.name}"?`)) return;
            
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/files/folders/${selectedFile.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                showToast('Folder deleted successfully', 'success');
                loadFiles();
            } else {
                showToast(data.message, 'error');
            }
            
            contextMenu.classList.remove('active');
        });
    }
}

// Setup search
function setupSearch() {
    const searchInput = document.getElementById('fileSearch');
    const searchBtn = document.getElementById('searchBtn');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', performSearch);
    }
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
}

// Perform search
async function performSearch() {
    const searchInput = document.getElementById('fileSearch');
    const query = searchInput.value.trim();
    
    if (!query) {
        loadFiles();
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/search?query=${encodeURIComponent(query)}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayFiles(data.data);
            showToast(`Found ${data.count} results`, 'info');
        }
    } catch (error) {
        console.error('Search error:', error);
        showToast('Search failed', 'error');
    }
}

// Initialize file management
if (window.location.pathname.includes('dashboard.html')) {
    setupFileUpload();
    setupContextMenu();
    setupSearch();
    
    // Setup folder creation button
    const createFolderBtn = document.getElementById('createFolderBtn');
    if (createFolderBtn) {
        createFolderBtn.addEventListener('click', createFolder);
    }
    
    // Setup back button
    const backBtn = document.getElementById('backBtn');
    if (backBtn) {
        backBtn.addEventListener('click', navigateBack);
    }
}

// Make functions globally available
window.showContextMenu = showContextMenu;
window.openFolder = openFolder;
window.openFile = openFile;
window.navigateToRoot = navigateToRoot;
window.navigateToLevel = navigateToLevel;
window.navigateBack = navigateBack;
