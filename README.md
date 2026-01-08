# PDF Dark Mode Converter

A minimal client-side web application that converts PDFs to dark mode. All processing happens entirely in your browser - no backend, no file uploads, no authentication.

## Features

- Upload PDF files via button or drag-and-drop
- Convert entire PDFs (multi-page support)
- Apply dark mode filter (invert + hue-rotate)
- Download converted PDF
- Real-time progress indicator
- File validation and error handling

## How to Run

### Option 1: Open Directly (Simple)
1. Simply open `index.html` in a modern web browser (Chrome, Firefox, Edge, Safari)
2. Note: Some browsers may have CORS restrictions when opening files directly

### Option 2: Use a Local Server (Recommended)
For the best experience, use a local development server:

**Using Python:**
```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```
Then open `http://localhost:8000` in your browser.

**Using Node.js (http-server):**
```bash
npx http-server -p 8000
```
Then open `http://localhost:8000` in your browser.

**Using VS Code Live Server:**
1. Install the "Live Server" extension in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"

## Usage

1. Click "Choose PDF File" or drag and drop a PDF file onto the upload area
2. Wait for processing (progress will be shown)
3. Click "Download Dark Mode PDF" when conversion is complete

## Technical Details

- **PDF Rendering**: PDF.js (Mozilla)
- **PDF Generation**: jsPDF
- **Dark Mode Filter**: CSS `invert(1) hue-rotate(180deg)` applied via canvas
- **No Dependencies**: All libraries loaded via CDN
- **Pure Client-Side**: No backend required

## Browser Compatibility

Works in all modern browsers that support:
- ES6 Modules
- Canvas API
- File API
- Blob API

Tested on Chrome, Firefox, Edge, and Safari.

## Limitations

- Large PDFs (>50MB) may take longer to process
- Very high-resolution PDFs may consume significant memory
- Processing happens in the browser, so performance depends on device capabilities


