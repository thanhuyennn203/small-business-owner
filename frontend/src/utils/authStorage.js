export const ACCESS_TOKEN_KEY = 'sbo_access_token';
export const AUTH_USER_KEY = 'sbo_auth_user';

function safeGetItem(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function safeRemoveItem(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function getStoredToken() {
  return (
    safeGetItem(window.localStorage, ACCESS_TOKEN_KEY) ||
    safeGetItem(window.sessionStorage, ACCESS_TOKEN_KEY) ||
    null
  );
}

export function getStoredUser() {
  const raw =
    safeGetItem(window.localStorage, AUTH_USER_KEY) ||
    safeGetItem(window.sessionStorage, AUTH_USER_KEY);

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveAuthSession({ token, user = null, remember = true }) {
  const targetStorage = remember ? window.localStorage : window.sessionStorage;
  const otherStorage = remember ? window.sessionStorage : window.localStorage;

  safeRemoveItem(otherStorage, ACCESS_TOKEN_KEY);
  safeRemoveItem(otherStorage, AUTH_USER_KEY);

  if (token) {
    safeSetItem(targetStorage, ACCESS_TOKEN_KEY, token);
  } else {
    safeRemoveItem(targetStorage, ACCESS_TOKEN_KEY);
  }

  if (user) {
    safeSetItem(targetStorage, AUTH_USER_KEY, JSON.stringify(user));
  } else {
    safeRemoveItem(targetStorage, AUTH_USER_KEY);
  }
}

export function updateStoredUser(user) {
  const hasLocalToken = Boolean(safeGetItem(window.localStorage, ACCESS_TOKEN_KEY));
  const hasSessionToken = Boolean(safeGetItem(window.sessionStorage, ACCESS_TOKEN_KEY));
  const targetStorage = hasLocalToken
    ? window.localStorage
    : hasSessionToken
      ? window.sessionStorage
      : window.localStorage;

  if (user) {
    safeSetItem(targetStorage, AUTH_USER_KEY, JSON.stringify(user));
  } else {
    safeRemoveItem(targetStorage, AUTH_USER_KEY);
  }
}

export function clearAuthSession() {
  safeRemoveItem(window.localStorage, ACCESS_TOKEN_KEY);
  safeRemoveItem(window.localStorage, AUTH_USER_KEY);
  safeRemoveItem(window.sessionStorage, ACCESS_TOKEN_KEY);
  safeRemoveItem(window.sessionStorage, AUTH_USER_KEY);
}
