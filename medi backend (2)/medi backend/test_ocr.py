import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv(override=True)

def test_gemini_setup():
    # Check if API key is configured
    api_key = os.getenv("GEMINI_API_KEY")
    
    if not api_key:
        print("ERROR: GEMINI_API_KEY not found in the environment variables.")
        print("Please make sure you have it set in your .env file.")
        return

    try:
        from google import genai
        client = genai.Client(api_key=api_key)
        
        # Test basic connection by listing models or creating a small request
        print("SUCCESS: Google Gemini Client initialized successfully!")
        
        # Simple test to see if API works
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents='Respond with "API is working!" if you can read this.'
        )
        print(f"SUCCESS: Gemini API Test Response: {response.text}")
        print("The OCR setup is completely ready to be used by the FastAPI backend.")
    except Exception as e:
        print(f"ERROR initializing Google Gemini: {e}")

if __name__ == "__main__":
    print("--- Testing OCR Setup (Gemini) ---")
    test_gemini_setup()
