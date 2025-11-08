// State
let currentImage = null;
let textBoxes = [];
let selectedBoxes = new Set();
let canvas = null;
let ctx = null;
let imageWidth = 0;
let imageHeight = 0;
let scale = 1;

// DOM Elements
const uploadSection = document.getElementById('uploadSection');
const loadingSection = document.getElementById('loadingSection');
const canvasSection = document.getElementById('canvasSection');
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const imageCanvas = document.getElementById('imageCanvas');
const textCount = document.getElementById('textCount');
const selectedCount = document.getElementById('selectedCount');
const selectAllBtn = document.getElementById('selectAllBtn');
const deselectAllBtn = document.getElementById('deselectAllBtn');
const copyBtn = document.getElementById('copyBtn');
const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');

// Initialize
function init() {
    canvas = imageCanvas;
    ctx = canvas.getContext('2d');

    // Upload area events
    uploadArea.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);

    // Canvas events
    canvas.addEventListener('click', handleCanvasClick);

    // Button events
    selectAllBtn.addEventListener('click', selectAll);
    deselectAllBtn.addEventListener('click', deselectAll);
    copyBtn.addEventListener('click', copySelectedText);
    saveBtn.addEventListener('click', saveRedactedImage);
    resetBtn.addEventListener('click', reset);
}

// File handling
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processImage(file);
    }
}

function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        processImage(file);
    } else {
        showToast('Please drop an image file', 'error');
    }
}

// Image processing
async function processImage(file) {
    showSection('loading');

    const formData = new FormData();
    formData.append('image', file);

    try {
        const response = await fetch('/scan', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            currentImage = data.image;
            textBoxes = data.textBoxes;
            imageWidth = data.imageWidth;
            imageHeight = data.imageHeight;
            selectedBoxes.clear();

            displayImage();
            updateCounts();
            showSection('canvas');
            showToast(`Found ${textBoxes.length} text regions`, 'success');
        } else {
            showToast(data.error || 'Failed to process image', 'error');
            showSection('upload');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Failed to process image', 'error');
        showSection('upload');
    }
}

function displayImage() {
    const img = new Image();
    img.onload = function() {
        // Calculate scale to fit canvas
        const maxWidth = canvas.parentElement.clientWidth - 40;
        const maxHeight = 600;
        scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);

        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        drawCanvas();
    };
    img.src = currentImage;
}

function drawCanvas() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw image
    const img = new Image();
    img.onload = function() {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawTextBoxes();
    };
    img.src = currentImage;
}

function drawTextBoxes() {
    textBoxes.forEach((box, index) => {
        const isSelected = selectedBoxes.has(index);
        const bbox = box.bbox;

        // Scale coordinates
        const scaledBbox = bbox.map(point => [point[0] * scale, point[1] * scale]);

        // Draw polygon
        ctx.beginPath();
        ctx.moveTo(scaledBbox[0][0], scaledBbox[0][1]);
        for (let i = 1; i < scaledBbox.length; i++) {
            ctx.lineTo(scaledBbox[i][0], scaledBbox[i][1]);
        }
        ctx.closePath();

        // Fill and stroke
        if (isSelected) {
            ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
            ctx.fill();
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
        } else {
            ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
            ctx.fill();
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = 1.5;
        }
        ctx.stroke();

        // Draw text label
        if (!isSelected) {
            const x = Math.min(...bbox.map(p => p[0])) * scale;
            const y = Math.min(...bbox.map(p => p[1])) * scale - 5;

            ctx.font = '12px sans-serif';
            ctx.fillStyle = '#22c55e';
            ctx.fillText(box.text, x, y);
        }
    });
}

function handleCanvasClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    // Check which box was clicked
    for (let i = textBoxes.length - 1; i >= 0; i--) {
        if (isPointInPolygon([x, y], textBoxes[i].bbox)) {
            toggleSelection(i);
            return;
        }
    }
}

function isPointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i][0], yi = polygon[i][1];
        const xj = polygon[j][0], yj = polygon[j][1];

        const intersect = ((yi > point[1]) !== (yj > point[1]))
            && (point[0] < (xj - xi) * (point[1] - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

function toggleSelection(index) {
    if (selectedBoxes.has(index)) {
        selectedBoxes.delete(index);
    } else {
        selectedBoxes.add(index);
    }
    updateCounts();
    drawCanvas();
}

function selectAll() {
    selectedBoxes.clear();
    textBoxes.forEach((_, index) => selectedBoxes.add(index));
    updateCounts();
    drawCanvas();
}

function deselectAll() {
    selectedBoxes.clear();
    updateCounts();
    drawCanvas();
}

function updateCounts() {
    textCount.textContent = `${textBoxes.length} text region${textBoxes.length !== 1 ? 's' : ''} detected`;
    selectedCount.textContent = `${selectedBoxes.size} selected`;

    // Enable/disable buttons
    const hasSelection = selectedBoxes.size > 0;
    copyBtn.disabled = !hasSelection;
    saveBtn.disabled = !hasSelection;
}

// Copy to clipboard
async function copySelectedText() {
    const selectedText = Array.from(selectedBoxes)
        .sort((a, b) => {
            // Sort by vertical position (top to bottom)
            const aY = Math.min(...textBoxes[a].bbox.map(p => p[1]));
            const bY = Math.min(...textBoxes[b].bbox.map(p => p[1]));
            return aY - bY;
        })
        .map(index => textBoxes[index].text)
        .join('\n');

    try {
        await navigator.clipboard.writeText(selectedText);
        showToast('Text copied to clipboard!', 'success');
    } catch (error) {
        console.error('Error copying to clipboard:', error);
        showToast('Failed to copy to clipboard', 'error');
    }
}

// Save redacted image
async function saveRedactedImage() {
    try {
        showToast('Generating redacted image...', 'info');

        const redactions = Array.from(selectedBoxes).map(index => ({
            bbox: textBoxes[index].bbox,
            text: textBoxes[index].text
        }));

        const response = await fetch('/redact', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                image: currentImage,
                redactions: redactions
            })
        });

        const data = await response.json();

        if (data.success) {
            // Download the redacted image
            const downloadResponse = await fetch('/download', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    image: data.redactedImage
                })
            });

            const blob = await downloadResponse.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'redacted_image.png';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            showToast('Redacted image saved!', 'success');
        } else {
            showToast(data.error || 'Failed to redact image', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Failed to save redacted image', 'error');
    }
}

// UI helpers
function showSection(section) {
    uploadSection.style.display = 'none';
    loadingSection.style.display = 'none';
    canvasSection.style.display = 'none';

    if (section === 'upload') {
        uploadSection.style.display = 'block';
    } else if (section === 'loading') {
        loadingSection.style.display = 'block';
    } else if (section === 'canvas') {
        canvasSection.style.display = 'block';
    }
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function reset() {
    currentImage = null;
    textBoxes = [];
    selectedBoxes.clear();
    fileInput.value = '';
    showSection('upload');
}

// Initialize on load
init();
