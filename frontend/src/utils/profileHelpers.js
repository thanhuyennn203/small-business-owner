import dayjs from 'dayjs';
import {
  MAX_NAME_LENGTH,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
  PHONE_REGEX,
  getUtf8ByteLength,
} from './validators';

export const PROFILE_PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
export const PROFILE_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DEFAULT_UPLOAD_BASE_URL = 'http://localhost:5000';

/**
 * Extracts up to 2 uppercase initials from a display name.
 * Examples: "Linh Tran" -> "LT", "Hứa Thị Ngọc Huyền" -> "HH", "Anna" -> "A".
 */
export function getUserInitials(name) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) return '';

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return (Array.from(words[0])[0] || '').toUpperCase();
  }

  const first = Array.from(words[0])[0] || '';
  const last = Array.from(words[words.length - 1])[0] || '';
  return `${first}${last}`.toUpperCase();
}

/** Formats ISO date/timestamp as DD/MM/YYYY for the "Member since" field. */
export function formatMemberSince(value) {
  if (!value) return '—';
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('DD/MM/YYYY') : '—';
}

/** Strips all whitespace from phone input; returns null when empty. */
export function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/\s+/g, '');
  return cleaned || null;
}

/** Resolves backend static upload path (e.g. /uploads/users/...) into a displayable image URL. */
export function resolveUploadUrl(path) {
  if (typeof path !== 'string') return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  if (/^(https?:|blob:|data:)/i.test(trimmed)) return trimmed;

  const baseUrl = (import.meta.env.VITE_UPLOAD_BASE_URL || DEFAULT_UPLOAD_BASE_URL).replace(
    /\/+$/,
    ''
  );
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${baseUrl}${normalizedPath}`;
}

/** Client-side photo validation matching docs/api/features/uploads.md (user purpose: 2 MB). */
export function validatePhotoFile(file) {
  if (!file) return 'File is required';
  if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
    return 'Only JPG, PNG or WebP images are allowed';
  }
  if (file.size > PROFILE_PHOTO_MAX_BYTES) {
    return 'File is too large (max 2 MB)';
  }
  return null;
}

/** Returns field error messages matching BE SBO-78 update profile rules. */
export function validateProfileValues({ name, phone }) {
  const errors = {};
  const trimmedName = typeof name === 'string' ? name.trim() : '';

  if (!trimmedName) {
    errors.name = 'Name is required';
  } else if (trimmedName.length > MAX_NAME_LENGTH) {
    errors.name = `Name must be at most ${MAX_NAME_LENGTH} characters`;
  }

  if (phone !== undefined && phone !== null && phone !== '') {
    if (typeof phone !== 'string') {
      errors.phone = 'Phone must be 10 digits starting with 0';
    } else {
      const cleaned = normalizePhone(phone);
      if (cleaned && !PHONE_REGEX.test(cleaned)) {
        errors.phone = 'Phone must be 10 digits starting with 0';
      }
    }
  }

  return errors;
}

export const profileNameValidationRules = [
  {
    validator: (_, value) => {
      const { name } = validateProfileValues({ name: value, phone: '' });
      return name ? Promise.reject(new Error(name)) : Promise.resolve();
    },
  },
];

export const profilePhoneValidationRules = [
  {
    validator: (_, value) => {
      const { phone } = validateProfileValues({ name: 'valid', phone: value });
      return phone ? Promise.reject(new Error(phone)) : Promise.resolve();
    },
  },
];

/** Returns field error messages matching BE SBO-78 change password rules. */
export function validateChangePasswordValues({ currentPassword, newPassword, confirmNewPassword }) {
  const errors = {};
  const current = typeof currentPassword === 'string' ? currentPassword : '';
  const next = typeof newPassword === 'string' ? newPassword : '';
  const confirm = typeof confirmNewPassword === 'string' ? confirmNewPassword : '';

  if (!current) {
    errors.currentPassword = 'Current password is required';
  }

  if (!next) {
    errors.newPassword = 'New password is required';
  } else if (next.length < MIN_PASSWORD_LENGTH || getUtf8ByteLength(next) > MAX_PASSWORD_BYTES) {
    errors.newPassword = `New password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_BYTES} characters`;
  } else if (current && next === current) {
    errors.newPassword = 'New password must differ from current password';
  }

  if (!confirm) {
    errors.confirmNewPassword = 'Please confirm your new password';
  } else if (next && confirm !== next) {
    errors.confirmNewPassword = 'Passwords do not match';
  }

  return errors;
}

export const currentPasswordValidationRules = [
  {
    validator: (_, value) => {
      const { currentPassword } = validateChangePasswordValues({
        currentPassword: value,
        newPassword: 'placeholder-password',
        confirmNewPassword: 'placeholder-password',
      });
      return currentPassword ? Promise.reject(new Error(currentPassword)) : Promise.resolve();
    },
  },
];

export function createNewPasswordValidationRules(currentFieldName = 'currentPassword') {
  return [
    ({ getFieldValue }) => ({
      validator(_, value) {
        const { newPassword } = validateChangePasswordValues({
          currentPassword: getFieldValue(currentFieldName) ?? '',
          newPassword: value,
          confirmNewPassword: value ?? '',
        });
        return newPassword ? Promise.reject(new Error(newPassword)) : Promise.resolve();
      },
    }),
  ];
}

export function createConfirmNewPasswordRules(newFieldName = 'newPassword') {
  return [
    ({ getFieldValue }) => ({
      validator(_, value) {
        const nextPassword = getFieldValue(newFieldName) ?? '';
        const { confirmNewPassword } = validateChangePasswordValues({
          currentPassword: 'placeholder-current',
          newPassword: nextPassword,
          confirmNewPassword: value,
        });
        return confirmNewPassword
          ? Promise.reject(new Error(confirmNewPassword))
          : Promise.resolve();
      },
    }),
  ];
}
