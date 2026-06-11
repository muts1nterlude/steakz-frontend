import axios from 'axios';

function normalizeApiBaseUrl(rawUrl: string) {
  const url = rawUrl.trim();
  if (url.endsWith('/api')) {
    return url.slice(0, -4).replace(/\/$/, '');
  }
  return url.replace(/\/$/, '');
}

const baseURL = import.meta.env.VITE_API_BASE_URL
  ? normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL)
  : '';

const api = axios.create({
  baseURL,
  withCredentials: true,
});

let activeBranchId: string | null = null;

export function setApiActiveBranchId(branchId: string | null) {
  activeBranchId = branchId;
}

api.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase();

  if (method === 'get' && activeBranchId) {
    config.params = {
      ...(config.params || {}),
      branchId: activeBranchId,
    };
  }

  return config;
});

export function getAxiosErrorMessage(
  error: unknown,
  fallback = 'The request could not be completed. Please try again.'
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: unknown; error?: unknown }
      | string
      | undefined;

    if (typeof data === 'string') return data;
    if (typeof data?.message === 'string') return data.message;
    if (typeof data?.error === 'string') return data.error;
    if (error.message) return error.message;
  }

  if (error instanceof Error) return error.message;
  return fallback;
}

export default api;
