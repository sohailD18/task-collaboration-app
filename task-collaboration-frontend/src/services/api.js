import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const response = await axios.post(`${API_URL}/auth/refresh/`, {
          refresh: refreshToken,
        });

        const { access, refresh } = response.data;
        localStorage.setItem('access_token', access);
        if (refresh) {
          localStorage.setItem('refresh_token', refresh);
        }

        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${access}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear tokens and redirect to login
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');

        // Redirect to login page
        window.location.href = '/login';

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register/', data),
  login: (data) => api.post('/auth/login/', data),
  logout: () => api.post('/auth/logout/'),
  getProfile: () => api.get('/auth/profile/'),
  updateProfile: (data) => api.put('/auth/profile/', data),
};

// Users API
export const usersAPI = {
  search: (query) => api.get('/auth/users/search/', { params: { q: query } }),
};

// Boards API
export const boardsAPI = {
  list: (params) => api.get('/boards/', { params }),
  create: (data) => api.post('/boards/', data),
  get: (id) => api.get(`/boards/${id}/`),
  update: (id, data) => api.put(`/boards/${id}/`, data),
  delete: (id) => api.delete(`/boards/${id}/`),
  getMembers: (boardId) => api.get(`/boards/${boardId}/members/`),
  addMember: (boardId, data) => api.post(`/boards/${boardId}/members/`, data),
  removeMember: (boardId, memberId) => api.delete(`/boards/${boardId}/members/${memberId}/`),
  getActivity: (boardId) => api.get(`/boards/${boardId}/activity/`),
};

// Lists API
export const listsAPI = {
  getByBoard: (boardId) => api.get(`/lists/board/${boardId}/lists/`),
  create: (data) => api.post('/lists/board/' + data.board_id + '/lists/', data),
  update: (id, data) => api.put(`/lists/${id}/`, data),
  delete: (id) => api.delete(`/lists/${id}/`),
  reorder: (data) => api.post('/lists/reorder/', data),
};

// Tasks API
export const tasksAPI = {
  getByList: (listId) => api.get(`/tasks/list/${listId}/tasks/`),
  create: (data) => api.post('/tasks/list/' + data.list_id + '/tasks/', data),
  get: (id) => api.get(`/tasks/${id}/`),
  update: (id, data) => api.put(`/tasks/${id}/`, data),
  delete: (id) => api.delete(`/tasks/${id}/`),
  assign: (taskId, userId) => api.post(`/tasks/${taskId}/assign/`, { user_id: userId }),
  unassign: (taskId) => api.delete(`/tasks/${taskId}/unassign/`),
  move: (data) => api.post('/tasks/move/', data),
  bulkUpdate: (data) => api.post('/tasks/bulk-update/', data),
  search: (params) => api.get('/tasks/search/', { params }),
  // Labels
  createLabel: (taskId, data) => api.post(`/tasks/${taskId}/labels/`, data),
  updateLabel: (labelId, data) => api.patch(`/tasks/labels/${labelId}/`, data),
  deleteLabel: (labelId) => api.delete(`/tasks/labels/${labelId}/delete/`),
  // Comments
  getComments: (taskId) => api.get(`/tasks/${taskId}/comments/`),
  createComment: (taskId, data) => api.post(`/tasks/${taskId}/comments/`, data),
  updateComment: (commentId, data) => api.put(`/tasks/comments/${commentId}/`, data),
  deleteComment: (commentId) => api.delete(`/tasks/comments/${commentId}/delete/`),
  // Attachments
  getAttachments: (taskId) => api.get(`/tasks/${taskId}/attachments/`),
  uploadAttachment: (taskId, file, config = {}) => {
    const formData = new FormData();
    // Check if file is already FormData or a File object
    if (file instanceof FormData) {
      // Already FormData
      return api.post(`/tasks/${taskId}/attachments/`, file, {
        headers: { 'Content-Type': 'multipart/form-data' },
        ...config,
      });
    } else {
      // It's a File object
      formData.append('file', file);
      return api.post(`/tasks/${taskId}/attachments/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        ...config,
      });
    }
  },
  deleteAttachment: (attachmentId) => api.delete(`/tasks/attachments/${attachmentId}/delete/`),
  getAttachmentUrl: (attachmentId) => `${API_URL}/tasks/attachments/${attachmentId}/download/`,
  // Dependencies
  getDependencies: (taskId) => api.get(`/tasks/${taskId}/dependencies/`),
  addDependency: (taskId, dependsOnTaskId) => api.post(`/tasks/${taskId}/dependencies/add/`, {
    depends_on_task_id: dependsOnTaskId
  }),
  deleteDependency: (dependencyId) => api.delete(`/tasks/dependencies/${dependencyId}/delete/`),
  searchDependencyTasks: (taskId, query) => api.get(`/tasks/${taskId}/dependencies/search/`, {
    params: { query }
  }),
};

// Task Templates API
export const templatesAPI = {
  list: () => api.get('/templates/'),
  create: (data) => api.post('/templates/', data),
  get: (id) => api.get(`/templates/${id}/`),
  update: (id, data) => api.put(`/templates/${id}/`, data),
  delete: (id) => api.delete(`/templates/${id}/`),
  createTask: (templateId, data) => api.post(`/templates/${templateId}/create-task/`, data),
};

// Analytics API
export const analyticsAPI = {
  getBoardAnalytics: (boardId) => api.get(`/analytics/board/${boardId}/`),
  getUserDashboard: () => api.get(`/analytics/dashboard/`),
};

export default api;
