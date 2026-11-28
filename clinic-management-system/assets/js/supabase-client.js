// =========================================================
// supabase-client.js — Database Connection
// =========================================================

// 1. Removed /rest/v1/ from the end of the URL
const SUPABASE_URL = "https://axbkwgglcdywogivzrwe.supabase.co"; 
const SUPABASE_ANON_KEY = "sb_publishable_EEZRKaPjDG-fSb1i97_8PQ_KUAXRYa8";

// 2. Changed 'Supabase' to lowercase 'supabase'
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);