import { API_ENDPOINTS } from '../constants/apiEndpoints';
import apiClient from './apiClient';
import { uploadMockImage } from './mock/uploadsMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * POST /api/uploads (multipart/form-data)
 * purpose: 'user' | 'category' | 'ingredient' | 'transaction'
 * Returns the saved path, e.g. "/uploads/categories/<uuid>.jpg"
 */
export async function uploadImage(file, purpose) {
  if (USE_MOCK) {
    const result = await uploadMockImage(file);
    return result.data.url;
  }

  // purpose goes first, so the server knows the size limit before it reads the file
  const formData = new FormData();
  formData.append('purpose', purpose);
  formData.append('file', file);

  const result = await apiClient.post(API_ENDPOINTS.UPLOADS, formData, {
    // apiClient sends JSON by default; this lets the browser send the file
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return result.data.url;
}
