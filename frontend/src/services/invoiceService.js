import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Response interceptor for consistent error messages
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Something went wrong.';
    return Promise.reject(new Error(message));
  }
);

export const invoiceService = {
  getAll: (archived = false) =>
    api.get(`/invoices${archived ? '?archived=true' : ''}`),

  getById: (id) => api.get(`/invoices/${id}`),

  create: (data) => api.post('/invoices', data),

  addPayment: (id, data) => api.post(`/invoices/${id}/payments`, data),

  archive: (id) => api.post(`/invoices/${id}/archive`),

  restore: (id) => api.post(`/invoices/${id}/restore`),

  getStats: () => api.get('/invoices/stats'),
};
