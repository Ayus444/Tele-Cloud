import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('tc_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('tc_token');
      localStorage.removeItem('tc_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

// Files API
export const filesAPI = {
  upload: (formData, onProgress) =>
    api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000, // 5 min for large files
      onUploadProgress: (e) => {
        if (onProgress) {
          onProgress(Math.round((e.loaded * 100) / e.total));
        }
      },
    }),

  list: (params) => api.get('/files', { params }),

  stats: () => api.get('/files/stats'),

  download: (fileId, fileName) => {
    // This streams through our backend, not directly from Telegram
    return api.get(`/files/download/${fileId}`, {
      responseType: 'blob',
      timeout: 300000,
    }).then((response) => {
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    });
  },

  getPreviewUrl: (fileId) => `${API_URL}/files/preview/${fileId}`,
  getThumbnailUrl: (fileId) => `${API_URL}/files/thumbnail/${fileId}`,

  rename: (fileId, fileName) => api.patch(`/files/${fileId}/rename`, { fileName }),

  delete: (fileId) => api.delete(`/files/${fileId}`),

  permanentDelete: (fileId) => api.delete(`/files/${fileId}/permanent`),

  restore: (fileId) => api.post(`/files/${fileId}/restore`),

  bulkDelete: (fileIds, permanent = false) =>
    api.post('/files/bulk-delete', { fileIds, permanent }),
};

export default api;
