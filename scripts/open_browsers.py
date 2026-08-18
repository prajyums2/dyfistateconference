"""Open two browser windows: admin session and delegate session."""
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager
from selenium.webdriver.chrome.service import Service

BASE = "http://localhost:3000"

def make_driver():
    opts = Options()
    opts.add_experimental_option("detach", True)
    return webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=opts)

def login(driver, url, email, password):
    driver.get(url)
    wait = WebDriverWait(driver, 10)
    wait.until(EC.presence_of_element_located((By.ID, "email"))).send_keys(email)
    driver.find_element(By.ID, "password").send_keys(password)
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    # Wait for redirect to complete
    WebDriverWait(driver, 10).until(EC.url_changes(url))

print("Opening admin browser...")
admin = make_driver()
login(admin, f"{BASE}/login", "admin@dyfi.org", "admin123")
admin.get(f"{BASE}/admin")

print("Opening delegate browser...")
delegate = make_driver()
login(delegate, f"{BASE}/login", "delegate.thiruvananthapuram.1@dyfi.org", "dyfi@123")
delegate.get(f"{BASE}/dashboard")

print("""
  Admin at http://localhost:3000/admin
  Delegate at http://localhost:3000/dashboard
  Both browsers will stay open.
""")
