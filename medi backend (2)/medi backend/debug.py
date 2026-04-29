import os
from dotenv import load_dotenv
load_dotenv()
from app.services.ocr_service import extract_text_from_image
with open('uploads/ocr/3d52a2bae50845c283dabc74abfd9144.jpg', 'rb') as f:
    print(extract_text_from_image(f.read(), 'image/jpeg'))
