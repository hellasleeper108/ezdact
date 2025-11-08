# EZDact - ML Text Scanner & Redactor

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.8+-blue.svg)

EZDact is a powerful web application that uses machine learning to automatically detect and extract text from images, making it super easy to select and redact sensitive information. Simply upload an image, select the text you want to copy or redact, and export with just one click.

## Features

- **ML-Powered OCR**: Automatic text detection and extraction using EasyOCR
- **Interactive Selection**: Click on detected text regions to select/deselect them
- **Visual Feedback**: See all detected text regions highlighted on your image
- **Copy to Clipboard**: Extract selected text and copy it directly to your clipboard
- **Redaction**: Black out selected text regions and save the redacted image
- **Drag & Drop**: Easy image upload with drag-and-drop support
- **Clean Interface**: Modern, responsive UI that works on desktop and mobile

## Screenshots

The application provides:
- Drag-and-drop image upload area
- Real-time OCR processing with loading indicator
- Interactive canvas showing detected text regions (green boxes)
- Selected regions highlighted in blue
- One-click copy to clipboard or save redacted image

## Installation

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- 2GB+ RAM (for ML models)

### Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd ezdact
   ```

2. **Create a virtual environment** (recommended)
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

   Note: First installation will take a few minutes as it downloads PyTorch and EasyOCR models (~500MB).

4. **Run the application**
   ```bash
   python app.py
   ```

5. **Open your browser**
   ```
   http://127.0.0.1:5000
   ```

## Usage

### Scanning Text

1. **Upload an Image**
   - Click the upload area or drag and drop an image file
   - Supported formats: PNG, JPG, JPEG (max 16MB)

2. **Wait for Processing**
   - The ML model will automatically detect all text regions in the image
   - This typically takes 2-10 seconds depending on image size

3. **View Detected Text**
   - All detected text regions are outlined in green boxes
   - Hover to see the detected text label
   - The info bar shows total regions detected

### Selecting & Redacting

1. **Select Text Regions**
   - Click on any green box to select it (turns blue)
   - Click again to deselect
   - Use "Select All" or "Deselect All" buttons for bulk actions

2. **Copy Text**
   - Select the text regions you want to extract
   - Click "Copy Selected Text" button
   - Text is copied to clipboard in top-to-bottom order

3. **Save Redacted Image**
   - Select the text regions you want to redact (black out)
   - Click "Save Redacted Image" button
   - A PNG file with redacted regions will be downloaded

### Tips

- **High Contrast Images**: OCR works best with clear, high-contrast text
- **Supported Languages**: Currently configured for English (easily extendable)
- **Multiple Selections**: You can select any combination of text regions
- **Quick Reset**: Click "Upload New Image" to start over

## Project Structure

```
ezdact/
├── app.py                 # Flask backend with OCR logic
├── requirements.txt       # Python dependencies
├── templates/
│   └── index.html        # Main HTML interface
├── static/
│   ├── style.css         # Styling
│   └── script.js         # Frontend logic
└── uploads/              # Temporary upload directory
```

## Configuration

### Adding More Languages

Edit `app.py` line 15 to add more languages:

```python
# Single language
reader = easyocr.Reader(['en'], gpu=False)

# Multiple languages
reader = easyocr.Reader(['en', 'es', 'fr'], gpu=False)
```

Supported languages: English, Spanish, French, German, Chinese, Japanese, Korean, and [80+ more](https://www.jaided.ai/easyocr/).

### GPU Acceleration

If you have a CUDA-compatible GPU, enable GPU acceleration:

```python
reader = easyocr.Reader(['en'], gpu=True)
```

This can significantly speed up processing.

### Changing Port

Edit `app.py` line 113:

```python
app.run(debug=True, host='0.0.0.0', port=5000)  # Change port number here
```

## Technical Details

### Stack

- **Backend**: Flask (Python web framework)
- **OCR Engine**: EasyOCR (deep learning-based text detection)
- **Image Processing**: OpenCV, PIL/Pillow
- **ML Framework**: PyTorch
- **Frontend**: Vanilla JavaScript, HTML5 Canvas, CSS3

### How It Works

1. User uploads an image via the web interface
2. Flask receives the image and passes it to EasyOCR
3. EasyOCR uses deep learning models to detect and recognize text
4. Bounding boxes and text are sent back to the frontend
5. Canvas API draws interactive boxes over the image
6. User selects regions to copy or redact
7. Backend processes the request and returns the result

### Performance

- **Model Loading**: ~5-10 seconds on first request (cached afterward)
- **OCR Processing**: 2-10 seconds per image (depends on size/complexity)
- **Memory Usage**: ~1-2GB RAM (for ML models)
- **Max Image Size**: 16MB (configurable in `app.py`)

## Troubleshooting

### Installation Issues

**Problem**: PyTorch installation fails
```bash
# Try installing PyTorch separately first
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
```

**Problem**: EasyOCR model download fails
- Check your internet connection
- EasyOCR downloads models (~500MB) on first use
- Models are cached in `~/.EasyOCR/`

### Runtime Issues

**Problem**: "Out of memory" error
- Process smaller images (resize before upload)
- Close other applications
- Try GPU acceleration if available

**Problem**: Poor OCR accuracy
- Use higher resolution images
- Ensure good contrast between text and background
- Check if the correct language is configured

## Development

### Running in Development Mode

```bash
# Enable debug mode (auto-reload on code changes)
python app.py
```

Debug mode is enabled by default in `app.py`.

### Making Changes

- **Backend**: Edit `app.py` (auto-reloads in debug mode)
- **Frontend**: Edit files in `templates/` and `static/` (refresh browser)
- **Styling**: Modify `static/style.css`
- **Behavior**: Modify `static/script.js`

## License

MIT License - feel free to use this project for any purpose.

## Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## Acknowledgments

- [EasyOCR](https://github.com/JaidedAI/EasyOCR) for the excellent OCR engine
- [Flask](https://flask.palletsprojects.com/) for the web framework
- [PyTorch](https://pytorch.org/) for the ML framework

## Support

For issues or questions:
- Check the troubleshooting section above
- Review EasyOCR documentation for OCR-specific issues
- Open an issue on GitHub

---

Built with ❤️ using ML and Python
