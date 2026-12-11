import axios from 'axios';

export const AUTH_TOKEN_KEY = 'prime_rope_token';

// Keep auth token strictly in memory so closing/exiting the tab or browser logs out immediately.
let inMemoryToken = null;

export function clearLegacyStoredTokens() {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}

clearLegacyStoredTokens();

export function getAuthToken() {
  return inMemoryToken;
}

export function setAuthToken(token) {
  inMemoryToken = token || null;
  clearLegacyStoredTokens();
}

export function clearAuthToken() {
  inMemoryToken = null;
  clearLegacyStoredTokens();
}

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes('/auth/login')
    ) {
      clearAuthToken();
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred';

    const normalizedError = new Error(message);
    normalizedError.status = error.response?.status;
    normalizedError.errors = error.response?.data?.errors || [];
    return Promise.reject(normalizedError);
  }
);
