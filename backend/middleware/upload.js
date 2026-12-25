const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { getSupabase, isSupabaseConfigured, BUCKET } = require("../config/supabase");

// Buffer files in memory rather than writing straight to disk, so the same
// file data can go to either Supabase Storage or a local fallback folder.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
});

const localUploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(localUploadDir)) fs.mkdirSync(localUploadDir, { recursive: true });

/**
 * Uploads a raw buffer to cloud storage (Supabase) if configured, otherwise
 * falls back to writing it to the local uploads/ folder. Returns the URL to
 * store in the database. Used directly for generated files (e.g. PDF
 * certificates); uploadFile() below wraps this for multer file uploads.
 */
async function uploadBuffer(buffer, filename, mimetype, folder = "misc") {
  const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${filename}`;

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const objectPath = `${folder}/${unique}`;

    const { error } = await supabase.storage.from(BUCKET).upload(objectPath, buffer, {
      contentType: mimetype,
      upsert: false,
    });

    if (error) throw new Error(`Supabase upload failed: ${error.message}`);

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
    return data.publicUrl;
  }

  const localPath = path.join(localUploadDir, unique);
  fs.writeFileSync(localPath, buffer);
  return `/uploads/${unique}`;
}

/**
 * Uploads a multer file object to cloud storage (Supabase) if configured,
 * otherwise falls back to writing it to the local uploads/ folder.
 * Returns the URL to store in the database.
 *
 * @param {Express.Multer.File} file
 * @param {string} folder - logical subfolder, e.g. "materials", "assignments", "certificates"
 */
async function uploadFile(file, folder = "misc") {
  return uploadBuffer(file.buffer, file.originalname, file.mimetype, folder);
}

module.exports = { upload, uploadFile, uploadBuffer };
