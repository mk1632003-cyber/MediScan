import os
import logging
import uuid
from typing import List
from datetime import datetime

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.ocr import OCRHistory
from app.models.user import User
from app.schemas.ocr import OCRHistoryOut
from app.utils.security import get_current_user
from app.services.ocr_service import extract_text_from_image

router = APIRouter(prefix="/ocr", tags=["OCR"])
logger = logging.getLogger(__name__)

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
OCR_UPLOAD_DIR = os.path.join(UPLOAD_DIR, "ocr")
os.makedirs(OCR_UPLOAD_DIR, exist_ok=True)


@router.post("/upload", response_model=OCRHistoryOut, status_code=status.HTTP_201_CREATED)
async def upload_for_ocr(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    # Use Optional dependency if auth is not strictly required, but usually it's required.
    # Assuming get_current_user throws 401 if not authenticated.
    current_user: User = Depends(get_current_user)
):
    """
    Upload an image for Optical Character Recognition (OCR).
    Extracts text using Google Gemini API and saves history to DB.
    """
    if not file.content_type or not (file.content_type.startswith("image/") or file.content_type == "application/pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type: {file.content_type}. Only Images and PDF are allowed."
        )

    try:
        # Read file content
        content = await file.read()
        
        # Save file locally
        file_ext = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4().hex}{file_ext}"
        file_path = os.path.join(OCR_UPLOAD_DIR, unique_filename)
        
        with open(file_path, "wb") as f:
            f.write(content)
            
        # Google Gemini handles both images and PDFs natively.

        # Extract text using OCR Service
        extracted_text = extract_text_from_image(content, mime_type=file.content_type)

        # Save result to DB
        ocr_record = OCRHistory(
            user_id=current_user.id if current_user else None,
            file_name=file.filename,
            extracted_text=extracted_text,
            created_at=datetime.utcnow()
        )
        db.add(ocr_record)
        db.commit()
        db.refresh(ocr_record)

        return ocr_record

    except Exception as e:
        import traceback
        try:
            with open("ocr_error.log", "w", encoding="utf-8") as f:
                f.write(traceback.format_exc())
        except:
            pass
            
        logger.error(f"Error processing OCR upload: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while processing the image: {str(e)}"
        )


@router.get("/history", response_model=List[OCRHistoryOut])
def get_ocr_history(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all OCR history for the current authenticated user.
    """
    records = db.query(OCRHistory)\
                .filter(OCRHistory.user_id == current_user.id)\
                .order_by(OCRHistory.created_at.desc())\
                .offset(skip).limit(limit).all()
    return records


@router.get("/{id}", response_model=OCRHistoryOut)
def get_ocr_by_id(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific OCR history record by its ID.
    """
    record = db.query(OCRHistory)\
               .filter(OCRHistory.id == id)\
               .filter(OCRHistory.user_id == current_user.id)\
               .first()
               
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="OCR record not found")
        
    return record
