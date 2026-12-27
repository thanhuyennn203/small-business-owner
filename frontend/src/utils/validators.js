export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^0\d{9}$/;
export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 255;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_BYTES = 72;

export function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

export const nameValidationRules = [
  {
    validator: (_, value) => {
      const trimmed = typeof value === 'string' ? value.trim() : '';
      if (!trimmed || trimmed.length > MAX_NAME_LENGTH) {
        return Promise.reject(new Error(`Name is required (max ${MAX_NAME_LENGTH} characters)`));
      }
      return Promise.resolve();
    },
  },
];

export const emailValidationRules = [
  {
    validator: (_, value) => {
      const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
      if (!normalized || normalized.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(normalized)) {
        return Promise.reject(new Error('Email is invalid'));
      }
      return Promise.resolve();
    },
  },
];

export const passwordValidationRules = [
  {
    validator: (_, value) => {
      const password = typeof value === 'string' ? value : '';
      if (!password) {
        return Promise.reject(new Error('Password is required'));
      }
      if (
        password.length < MIN_PASSWORD_LENGTH ||
        getUtf8ByteLength(password) > MAX_PASSWORD_BYTES
      ) {
        return Promise.reject(
          new Error(`Password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_BYTES} characters`)
        );
      }
      return Promise.resolve();
    },
  },
];

export function createConfirmPasswordRules(passwordFieldName = 'password') {
  return [
    {
      required: true,
      message: 'Please confirm your password',
    },
    ({ getFieldValue }) => ({
      validator(_, value) {
        if (!value || getFieldValue(passwordFieldName) === value) {
          return Promise.resolve();
        }
        return Promise.reject(new Error('Passwords do not match'));
      },
    }),
  ];
}

export const loginEmailValidationRules = [
  {
    validator: (_, value) => {
      const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
      if (!normalized) {
        return Promise.reject(new Error('Email is required'));
      }
      if (normalized.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(normalized)) {
        return Promise.reject(new Error('Email is invalid'));
      }
      return Promise.resolve();
    },
  },
];

export const loginPasswordValidationRules = [
  {
    validator: (_, value) => {
      const password = typeof value === 'string' ? value : '';
      if (!password) {
        return Promise.reject(new Error('Password is required'));
      }
      return Promise.resolve();
    },
  },
];
