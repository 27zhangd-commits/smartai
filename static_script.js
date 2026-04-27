const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const chatBox = document.getElementById('chatBox');
const chatInput = document.getElementById('chatInput');
const fileSelect = document.getElementById('fileSelect');

// Upload area click
uploadArea.addEventListener('click', () => fileInput.click());

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.background = '#eef2ff';
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.background = '#f8f9ff';
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.background = '#f8f9ff';
    handleFiles(e.dataTransfer.files);
});

// File input change
fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
});

async function handleFiles(files) {
    for (let file of files) {
        const formData = new FormData();
        formData.append('file', file);
        
        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            
            if (response.ok) {
                addFileToList(file.name);
                loadFiles();
            }
        } catch (error) {
            console.error('Upload error:', error);
        }
    }
}

function addFileToList(filename) {
    const item = document.createElement('div');
    item.className = 'file-item';
    item.innerHTML = `<span>✓ ${filename}</span><button onclick="deleteFile('${filename}')">Delete</button>`;
    fileList.appendChild(item);
}

async function loadFiles() {
    try {
        const response = await fetch('/api/files');
        const data = await response.json();
        
        fileSelect.innerHTML = '<option value="">Select a file to analyze</option>';
        data.files.forEach(file => {
            const option = document.createElement('option');
            option.value = file;
            option.textContent = file;
            fileSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading files:', error);
    }
}

async function sendMessage() {
    const message = chatInput.value.trim();
    if (!message) return;
    
    addMessageToChat(message, 'user');
    chatInput.value = '';
    
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        
        const data = await response.json();
        addMessageToChat(JSON.stringify(data.response), 'ai');
    } catch (error) {
        addMessageToChat('Error: ' + error.message, 'ai');
    }
}

async function analyzeFile() {
    const filename = fileSelect.value;
    if (!filename) return;
    
    try {
        const response = await fetch(`/api/analyze?filename=${filename}&query=Analyze this file`);
        const data = await response.json();
        document.getElementById('analysisResult').innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
    } catch (error) {
        document.getElementById('analysisResult').innerHTML = 'Error: ' + error.message;
    }
}

function addMessageToChat(message, sender) {
    const div = document.createElement('div');
    div.className = `message ${sender}-message`;
    div.textContent = message;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// Load files on page load
loadFiles();