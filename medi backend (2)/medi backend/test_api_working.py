import requests
import uuid
import sys

BASE_URL = "http://localhost:8000"

def test_endpoint(name, method, path, json=None, headers=None, params=None):
    url = f"{BASE_URL}{path}"
    print(f"Testing {name}: {method} {url}...", end=" ", flush=True)
    try:
        if method == "GET":
            response = requests.get(url, params=params, headers=headers)
        elif method == "POST":
            response = requests.post(url, json=json, headers=headers)
        
        if response.status_code < 400:
            print(f"✅ SUCCESS ({response.status_code})")
            return response.json()
        else:
            print(f"❌ FAILED ({response.status_code})")
            print(f"   Response: {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def main():
    print("=== MediScan AI API Health Test ===")
    
    # 1. Root and Health
    test_endpoint("Root", "GET", "/")
    test_endpoint("Health Check", "GET", "/health")
    
    # 2. Auth - Register
    email = f"test_{uuid.uuid4().hex[:6]}@example.com"
    reg_data = {
        "name": "Test User",
        "email": email,
        "password": "password123",
        "role": "user"
    }
    reg_response = test_endpoint("Register User", "POST", "/api/auth/register", json=reg_data)
    
    if reg_response:
        token = reg_response.get("access_token")
        headers = {"Authorization": f"Bearer {token}"}
        
        # 3. Auth - Login JSON
        login_data = {
            "email": email,
            "password": "password123"
        }
        test_endpoint("Login JSON", "POST", "/api/auth/login-json", json=login_data)
        
        # 4. Medicines - Search
        test_endpoint("Medicine Search", "GET", "/api/medicines/search", params={"q": "para"})
        
        # 5. Medicines - List
        test_endpoint("Medicine List", "GET", "/api/medicines")
        
        # 6. Dashboard
        test_endpoint("Dashboard Stats", "GET", "/api/dashboard/stats", headers=headers)
        
    else:
        print("Skipping further tests as registration failed.")

if __name__ == "__main__":
    try:
        import requests
    except ImportError:
        print("Error: 'requests' library not found. Please install it with 'pip install requests'.")
        sys.exit(1)
        
    main()
