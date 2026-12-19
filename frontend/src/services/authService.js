import { API_ENDPOINTS } from '../constants/apiEndpoints';
import apiClient from './apiClient';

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
