pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const fileInput = document.getElementById('fileInput');
const uploadButton = document.getElementById('uploadButton');
const uploadArea = document.getElementById('uploadArea');
const status = document.getElementById('status');
const progress = document.getElementById('progress');
const downloadButton = document.getElementById('downloadButton');

let convertedPdfBlob = null;

function setStatus(message, type = '') {
    status.textContent = message;
    status.className = 'status' + (type ? ` ${type}` : '');
}

function setProgress(message) {
    progress.textContent = message;
}

function resetUI() {
    setStatus('');
    setProgress('');
    downloadButton.classList.remove('visible');
    convertedPdfBlob = null;
    uploadButton.disabled = false;
}

function handleFile(file) {
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setStatus('Please select a valid PDF file.', 'error');
        return;
    }

    if (file.size > 50 * 1024 * 1024) {
        if (!confirm('This file is quite large (>50MB). Processing may take a while. Continue?')) {
            resetUI();
            return;
        }
    }

    processPDF(file);
}

function applyDarkModeColorMapping(imageData) {
    const data = imageData.data;
    const targetBg = { r: 18, g: 18, b: 18 };
    const targetText = { r: 180, g: 180, b: 180 };
    const targetHeading = { r: 200, g: 200, b: 200 };

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (a === 0) continue;

        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
        const normalizedLuminance = luminance / 255;

        const gamma = 0.8;
        let adjustedLuminance = Math.pow(normalizedLuminance, gamma);

        const maxChannel = Math.max(r, g, b);
        const minChannel = Math.min(r, g, b);
        const saturation = maxChannel - minChannel;
        const isLikelyHeading = normalizedLuminance < 0.25 && saturation < 50 && maxChannel < 80;

        const invertedLuminance = 1.0 - adjustedLuminance;

        function smoothstep(t) {
            return t * t * (3 - 2 * t);
        }

        let finalR, finalG, finalB;

        if (invertedLuminance < 0.2) {
            const t = invertedLuminance / 0.2;
            const smoothT = smoothstep(t);
            finalR = 8 + (targetBg.r - 8) * smoothT;
            finalG = 8 + (targetBg.g - 8) * smoothT;
            finalB = 8 + (targetBg.b - 8) * smoothT;
        } else if (invertedLuminance > 0.8) {
            const t = (invertedLuminance - 0.8) / 0.2;
            const smoothT = smoothstep(t);
            const baseColor = isLikelyHeading ? targetHeading : targetText;
            finalR = 150 + (baseColor.r - 150) * smoothT;
            finalG = 150 + (baseColor.g - 150) * smoothT;
            finalB = 150 + (baseColor.b - 150) * smoothT;
        } else {
            const t = (invertedLuminance - 0.2) / 0.6;
            const smoothT = smoothstep(t);
            finalR = targetBg.r + (targetText.r - targetBg.r) * smoothT;
            finalG = targetBg.g + (targetText.g - targetBg.g) * smoothT;
            finalB = targetBg.b + (targetText.b - targetBg.b) * smoothT;
        }

        data[i] = Math.round(Math.max(0, Math.min(255, finalR)));
        data[i + 1] = Math.round(Math.max(0, Math.min(255, finalG)));
        data[i + 2] = Math.round(Math.max(0, Math.min(255, finalB)));
    }

    return imageData;
}

async function processPDF(file) {
    try {
        uploadButton.disabled = true;
        setStatus('Processing...', 'processing');
        setProgress('Loading PDF...');

        const arrayBuffer = await file.arrayBuffer();
        
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const numPages = pdf.numPages;

        setProgress(`Processing ${numPages} page${numPages > 1 ? 's' : ''}...`);

        const firstPage = await pdf.getPage(1);
        const firstViewport = firstPage.getViewport({ scale: 1.0 });
        const pageWidth = firstViewport.width;
        const pageHeight = firstViewport.height;

        const { jsPDF } = window.jspdf;
        const mmWidth = (pageWidth * 25.4) / 72;
        const mmHeight = (pageHeight * 25.4) / 72;
        const outputPdf = new jsPDF({
            unit: 'mm',
            format: [mmWidth, mmHeight],
            orientation: mmWidth > mmHeight ? 'landscape' : 'portrait'
        });

        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
            setProgress(`Processing page ${pageNum} of ${numPages}...`);

            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: 3.0 });

            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d', {
                alpha: true,
                desynchronized: false
            });
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = 'high';
            if (context.textRenderingOptimization) {
                context.textRenderingOptimization = 'optimizeQuality';
            }

            await page.render({
                canvasContext: context,
                viewport: viewport
            }).promise;

            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const processedImageData = applyDarkModeColorMapping(imageData);
            
            const filteredCanvas = document.createElement('canvas');
            const filteredContext = filteredCanvas.getContext('2d', {
                alpha: true
            });
            filteredCanvas.width = canvas.width;
            filteredCanvas.height = canvas.height;
            
            filteredContext.imageSmoothingEnabled = true;
            filteredContext.imageSmoothingQuality = 'high';
            
            filteredContext.putImageData(processedImageData, 0, 0);

            const imgData = filteredCanvas.toDataURL('image/jpeg', 0.95);

            if (pageNum > 1) {
                outputPdf.addPage([mmWidth, mmHeight]);
            }

            outputPdf.addImage(imgData, 'JPEG', 0, 0, mmWidth, mmHeight, undefined, 'FAST');
        }

        const pdfBlob = outputPdf.output('blob');
        convertedPdfBlob = pdfBlob;

        setStatus('Conversion complete!', 'success');
        setProgress('');
        downloadButton.classList.add('visible');
        uploadButton.disabled = false;

    } catch (error) {
        console.error('Error processing PDF:', error);
        setStatus('Error processing PDF. Please ensure the file is a valid PDF.', 'error');
        setProgress('');
        uploadButton.disabled = false;
    }
}

function downloadPDF() {
    if (!convertedPdfBlob) return;

    const url = URL.createObjectURL(convertedPdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dark-mode.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

uploadButton.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    handleFile(e.target.files[0]);
});

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) {
        handleFile(file);
    }
});

downloadButton.addEventListener('click', downloadPDF);

