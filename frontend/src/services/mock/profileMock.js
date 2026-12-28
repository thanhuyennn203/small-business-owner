/**
 * Mock data for GET /api/auth/me, PUT /api/auth/me, and PATCH /api/auth/me/password
 * (docs/api/features/auth.md, SBO-78).
 * Seeded from stored auth user when available so reload preserves updates in Mock Mode.
 */
import { getStoredUser } from '../../utils/authStorage';
import {
  normalizePhone,
  validateChangePasswordValues,
  validateProfileValues,
} from '../../utils/profileHelpers';
import { ApiError } from '../apiClient';

const MOCK_DELAY_MS = 350;
const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));

const DEFAULT_MOCK_PROFILE = {
  id: 1,
  name: 'Linh Tran',
  email: 'linh@example.com',
  phone: '0901234567',
  image: null,
  created_at: '2026-12-01T03:15:00.000Z',
};

let mockProfile = null;
let mockCurrentPassword = 'Password123';

function ensureMockProfile() {
  if (!mockProfile) {
    const stored = getStoredUser();
    mockProfile = {
      id: stored?.id ?? DEFAULT_MOCK_PROFILE.id,
      name: stored?.name ?? DEFAULT_MOCK_PROFILE.name,
      email: stored?.email ?? DEFAULT_MOCK_PROFILE.email,
      phone: stored?.phone !== undefined ? stored.phone : DEFAULT_MOCK_PROFILE.phone,
      image: stored?.image ?? DEFAULT_MOCK_PROFILE.image,
      created_at: stored?.created_at ?? DEFAULT_MOCK_PROFILE.created_at,
    };
  }
  return mockProfile;
}

export async function getMockProfile() {
  await delay();
  return {
    success: true,
    message: 'Success',
    data: { ...ensureMockProfile() },
  };
}

export async function updateMockProfile({ name, phone, image }) {
  await delay();
  const fieldErrorMap = validateProfileValues({ name, phone });
  const errors = Object.entries(fieldErrorMap).map(([field, message]) => ({ field, message }));

  if (errors.length > 0) {
    throw new ApiError({ status: 400, message: 'Validation failed', errors });
  }

  const current = ensureMockProfile();
  mockProfile = {
    ...current,
    name: name.trim(),
    phone: normalizePhone(phone),
    ...(image !== undefined ? { image } : {}),
  };

  return {
    success: true,
    message: 'Profile updated successfully',
    data: { ...mockProfile },
  };
}

export async function changeMockPassword({ current_password, new_password }) {
  await delay();
  const fieldErrorMap = validateChangePasswordValues({
    currentPassword: current_password,
    newPassword: new_password,
    confirmNewPassword: new_password,
  });

  const errors = [];
  if (fieldErrorMap.currentPassword) {
    errors.push({ field: 'current_password', message: fieldErrorMap.currentPassword });
  }
  if (fieldErrorMap.newPassword) {
    errors.push({ field: 'new_password', message: fieldErrorMap.newPassword });
  }

  if (errors.length > 0) {
    throw new ApiError({ status: 400, message: 'Validation failed', errors });
  }

  if (current_password !== mockCurrentPassword) {
    throw new ApiError({
      status: 400,
      message: 'Current password is incorrect',
      errors: [{ field: 'current_password', message: 'Current password is incorrect' }],
    });
  }

  mockCurrentPassword = new_password;

  return {
    success: true,
    message: 'Password changed successfully',
    data: null,
  };
}
