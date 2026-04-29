import os
import logging
from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

def extract_text_from_image(image_content: bytes, mime_type: str = "image/jpeg") -> str:
    """Extracts text from an image or document using Google Gemini API."""
    try:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise Exception("GEMINI_API_KEY is missing from the environment variables.")
            
        client = genai.Client(api_key=api_key)
        
        # Create a Part from the raw bytes to support both images and PDFs natively
        document_part = types.Part.from_bytes(data=image_content, mime_type=mime_type)
        
        prompt = """Please extract the following information from this prescription document and return it as a pure JSON object WITHOUT ANY markdown formatting or code blocks:
{
  "patient_name": "extracted patient name or empty string",
  "doctor_name": "extracted doctor name or empty string",
  "medicines": [
    {
      "medicine_name": "extracted name",
      "dosage": "extracted dosage (e.g. 500mg)",
      "frequency": "extracted frequency (e.g. 1-0-1 or twice daily)",
      "duration": "extracted duration (e.g. 5 days)",
      "priority_level": "one of: Critical, High Priority, Urgent, Regular"
    }
  ]
}
For the priority_level, rigorously classify each medicine into EXACTLY ONE of these categories based on its purpose:
1. Critical: Life-saving or very high-risk medicines. 
2. High Priority: Medicines for sudden or serious health issues. 
3. Urgent: Medicines for short-term treatments. 
4. Regular: Medicines for everyday or long-term health needs.

Do NOT include any extra text outside the JSON object. Do not wrap it in ```json blocks."""
        
        # Try with newer models first, fallback to older stable ones if High Demand (503)
        models_to_try = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash']
        response = None
        last_error = None
        
        for model_name in models_to_try:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=[document_part, prompt]
                )
                break  # Success, exit loop
            except Exception as e:
                logger.warning(f"Model {model_name} failed: {str(e)}. Trying next model...")
                last_error = e
                
        if response is None:
            raise Exception(f"All fallback models failed. Last error: {str(last_error)}")
        
        if not response.text:
            return ""
            
        return response.text
        
    except Exception as e:
        logger.error(f"Failed to extract text using Gemini: {str(e)}")
        raise Exception(f"Failed to process document with Gemini: {str(e)}")
