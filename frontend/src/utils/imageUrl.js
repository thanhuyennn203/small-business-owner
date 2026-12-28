const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_BASE_URL || 'http://localhost:5000';

// The API returns a path like "/uploads/categories/<uuid>.jpg"; <img> needs the full address
export function getImageUrl(path) {
  if (!path) return null;
  if (/^(blob:|data:|https?:)/.test(path)) return path;
  return `${UPLOAD_BASE_URL}${path}`;
}
