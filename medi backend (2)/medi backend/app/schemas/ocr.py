# ============================================
# MediScan AI — OCR Schemas
# ============================================

from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class OCRHistoryBase(BaseModel):
    file_name: str
    extracted_text: Optional[str] = None


class OCRHistoryCreate(OCRHistoryBase):
    user_id: Optional[int] = None


class OCRHistoryOut(OCRHistoryBase):
    id: int
    user_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True
