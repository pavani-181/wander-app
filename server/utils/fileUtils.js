import fs from "fs";
import path from "path";

/**
 * Safely deletes a physical file from the disk given its public URL.
 * Example URL: "/uploads/avatars/12345.jpg"
 * @param {string} url - The URL of the file to delete.
 */
export const deleteFileFromUrl = (url) => {
  if (!url || !url.startsWith("/uploads/")) return;

  const filename = path.basename(url);
  // Extract the specific folder from the URL (e.g. "avatars", "destinations", "blogs")
  // url format: /uploads/folder/filename.ext
  const parts = url.split("/");
  if (parts.length < 4) return;
  const folder = parts[2]; 

  const filepath = path.join(process.cwd(), "public", "uploads", folder, filename);
  
  fs.unlink(filepath, (err) => {
    if (err && err.code !== "ENOENT") {
      console.error(`Failed to delete physical file at ${filepath}:`, err);
    }
  });
};
