import axios from 'axios';
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import { ROUTES } from '../constants/routes';
import { IS_AUTH_ENABLED } from '../utils/authConfig';
import { clearAuthSession, getStoredToken } from '../utils/authStorage';

const PUBLIC_AUTH_PATHS = [API_ENDPOINTS.AUTH_LOGIN, API_ENDPOINTS.AUTH_REGISTER];

let unauthorizedHandler = null;

function isPublicAuthRequest(url) {
  if (typeof url !== 'string') {
    return false;
  }
  const pathname = url.split('?')[0];
  return PUBLIC_AUTH_PATHS.some((path) => pathname === path || pathname.endsWith(path));
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

/**
 * Unified API error matching BE error contract:
 * { success: false, message: string, errors: [{ field, message }] }
 */
export class ApiError extends Error {
  constructor({ status = null, message = 'Something went wrong', errors = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = Array.isArray(errors) ? errors : [];
  }
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT Bearer token from localStorage or sessionStorage when available
apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** A failed file download still carries the JSON error body, but as a Blob. */
async function readErrorBody(data) {
  if (!(data instanceof Blob)) return data;
  try {
    return JSON.parse(await data.text());
  } catch {
    return null;
  }
}

// Unwrap response body & normalize all API/network errors into ApiError
apiClient.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body?.success === false) {
      throw new ApiError({
        status: response.status,
        message: body.message || 'Request failed',
        errors: body.errors ?? [],
      });
    }
    // File downloads also need the headers, to read the file name
    return response.config.isFullResponse ? response : body;
  },
  async (error) => {
    if (error.response) {
      const { status } = error.response;
      const data = await readErrorBody(error.response.data);
      const apiError = new ApiError({
        status,
        message: data?.message || error.message || 'Request failed',
        errors: data?.errors ?? [],
      });

      if (status === 401 && IS_AUTH_ENABLED && !isPublicAuthRequest(error.config?.url)) {
        clearAuthSession();
        if (unauthorizedHandler) {
          unauthorizedHandler(apiError);
        } else if (window.location.pathname !== ROUTES.LOGIN) {
          window.location.replace(ROUTES.LOGIN);
        }
      }

      return Promise.reject(apiError);
    }

    return Promise.reject(
      new ApiError({
        message: 'Cannot connect to server. Please check if the backend is running.',
      })
    );
  }
);

export default apiClient;
