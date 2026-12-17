import axios from 'axios';

const ACCESS_TOKEN_KEY = 'sbo_access_token';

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

// Attach JWT Bearer token automatically when Auth is enabled
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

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
    return body;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      return Promise.reject(
        new ApiError({
          status,
          message: data?.message || error.message || 'Request failed',
          errors: data?.errors ?? [],
        })
      );
    }

    return Promise.reject(
      new ApiError({
        message: 'Cannot connect to server. Please check if the backend is running.',
      })
    );
  }
);

export default apiClient;
