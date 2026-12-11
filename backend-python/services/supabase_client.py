from supabase import create_client
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not supabase_url or not supabase_key:
    raise ValueError("❌ SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables must be set")

# Create singleton client instance
supabase = create_client(supabase_url, supabase_key)
