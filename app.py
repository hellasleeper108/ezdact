import os
import io
import base64
from flask import Flask, render_template, request, jsonify, send_file
from PIL import Image, ImageDraw, ImageFont
import easyocr
import numpy as np
import cv2

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
app.config['UPLOAD_FOLDER'] = 'uploads'

# Initialize EasyOCR reader (using English by default, can add more languages)
reader = None

def get_reader():
    """Lazy load the OCR reader to avoid loading it on import"""
    global reader
    if reader is None:
        reader = easyocr.Reader(['en'], gpu=False)
    return reader

# Create uploads folder if it doesn't exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/scan', methods=['POST'])
def scan_image():
    """Scan text from uploaded image using OCR"""
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image file provided'}), 400

        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400

        # Read image
        img_bytes = file.read()
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            return jsonify({'error': 'Invalid image file'}), 400

        # Convert image to base64 for returning to client
        pil_img = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        buffered = io.BytesIO()
        pil_img.save(buffered, format="PNG")
        img_base64 = base64.b64encode(buffered.getvalue()).decode()

        # Perform OCR
        ocr_reader = get_reader()
        results = ocr_reader.readtext(img)

        # Format results
        text_boxes = []
        for detection in results:
            bbox, text, confidence = detection
            # bbox is a list of 4 points [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
            text_boxes.append({
                'text': text,
                'confidence': float(confidence),
                'bbox': [[int(x), int(y)] for x, y in bbox]
            })

        return jsonify({
            'success': True,
            'image': f'data:image/png;base64,{img_base64}',
            'textBoxes': text_boxes,
            'imageWidth': img.shape[1],
            'imageHeight': img.shape[0]
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/redact', methods=['POST'])
def redact_image():
    """Apply redaction to image and return result"""
    try:
        data = request.json
        img_data = data.get('image')
        redactions = data.get('redactions', [])

        if not img_data:
            return jsonify({'error': 'No image data provided'}), 400

        # Decode base64 image
        img_data = img_data.split(',')[1] if ',' in img_data else img_data
        img_bytes = base64.b64decode(img_data)
        pil_img = Image.open(io.BytesIO(img_bytes))

        # Apply redactions
        draw = ImageDraw.Draw(pil_img)
        for redaction in redactions:
            bbox = redaction['bbox']
            # Draw black rectangle over the text
            x_coords = [point[0] for point in bbox]
            y_coords = [point[1] for point in bbox]
            x_min, x_max = min(x_coords), max(x_coords)
            y_min, y_max = min(y_coords), max(y_coords)
            draw.rectangle([x_min, y_min, x_max, y_max], fill='black')

        # Convert back to base64
        buffered = io.BytesIO()
        pil_img.save(buffered, format="PNG")
        redacted_base64 = base64.b64encode(buffered.getvalue()).decode()

        return jsonify({
            'success': True,
            'redactedImage': f'data:image/png;base64,{redacted_base64}'
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/download', methods=['POST'])
def download_image():
    """Download redacted image"""
    try:
        data = request.json
        img_data = data.get('image')

        if not img_data:
            return jsonify({'error': 'No image data provided'}), 400

        # Decode base64 image
        img_data = img_data.split(',')[1] if ',' in img_data else img_data
        img_bytes = base64.b64decode(img_data)

        return send_file(
            io.BytesIO(img_bytes),
            mimetype='image/png',
            as_attachment=True,
            download_name='redacted_image.png'
        )

    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("Starting OCR Text Redaction App...")
    print("Initializing OCR model (this may take a moment)...")
    get_reader()  # Pre-load the OCR model
    print("OCR model loaded successfully!")
    print("Access the app at: http://127.0.0.1:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
