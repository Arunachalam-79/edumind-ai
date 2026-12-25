const { createClient } = require("@supabase/supabase-js");

let supabase = null;

function getSupabase() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    return null; // not configured — callers fall back to local disk storage
  }
  if (!supabase) {
    supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  }
  return supabase;
}

function isSupabaseConfigured() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);
}

const BUCKET = process.env.SUPABASE_BUCKET || "edumind-files";

module.exports = { getSupabase, isSupabaseConfigured, BUCKET };
