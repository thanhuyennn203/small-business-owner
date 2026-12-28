import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { normalizePhone } from '../utils/profileHelpers';
import apiClient from './apiClient';
import { changeMockPassword, getMockProfile, updateMockProfile } from './mock/profileMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

/**
 * POST /api/auth/register
 * Request body: { name, email, password } (server decides role; never send confirmPassword or role)
 *
 * Expected BE response (201):
 * {
 *   success: true,
 *   message: "Registered successfully",
 *   data: { id, name, email, role }
 * }
 */
export async function register({ name, email, password }) {
  const payload = await apiClient.post(API_ENDPOINTS.AUTH_REGISTER, {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });

  return {
    success: true,
    message: payload?.message || 'Registered successfully',
    data: payload?.data ?? null,
  };
}

/**
 * POST /api/auth/login
 * Request body: { email, password }
 *
 * Expected BE response (200):
 * {
 *   success: true,
 *   message: "Login successful",
 *   data: { token, user: { id, name, email } }
 * }
 */
export async function login({ email, password }) {
  const payload = await apiClient.post(API_ENDPOINTS.AUTH_LOGIN, {
    email: email.trim().toLowerCase(),
    password,
  });

  return {
    success: true,
    message: payload?.message || 'Login successful',
    data: payload?.data ?? null,
  };
}

function normalizeProfile(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: raw.id,
    name: raw.name ?? '',
    email: raw.email ?? '',
    phone: raw.phone ?? null,
    image: raw.image ?? null,
    created_at: raw.created_at ?? null,
  };
}

/**
 * GET /api/auth/me
 * Response (200): { success, message, data: { id, name, email, phone, image, created_at } }
 */
export async function getProfile() {
  const payload = USE_MOCK ? await getMockProfile() : await apiClient.get(API_ENDPOINTS.AUTH_ME);
  return normalizeProfile(payload?.data);
}

/**
 * PUT /api/auth/me
 * Request body: { name, phone, image? } (image only when it changes; null removes it)
 */
export async function updateProfile({ name, phone, image }) {
  const body = {
    name: typeof name === 'string' ? name.trim() : '',
    phone: normalizePhone(phone),
  };
  if (image !== undefined) body.image = image;

  const payload = USE_MOCK
    ? await updateMockProfile(body)
    : await apiClient.put(API_ENDPOINTS.AUTH_ME, body);

  return {
    success: true,
    message: payload?.message || 'Profile updated successfully',
    data: normalizeProfile(payload?.data),
  };
}

/**
 * PATCH /api/auth/me/password
 * Request body: { current_password, new_password } (never send confirm_password)
 */
export async function changePassword({ currentPassword, newPassword }) {
  const body = {
    current_password: currentPassword,
    new_password: newPassword,
  };

  const payload = USE_MOCK
    ? await changeMockPassword(body)
    : await apiClient.patch(API_ENDPOINTS.AUTH_ME_PASSWORD, body);

  return {
    success: true,
    message: payload?.message || 'Password changed successfully',
    data: null,
  };
}
