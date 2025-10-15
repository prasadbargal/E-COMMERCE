import api from './api';

const adminService = {
  // Auth
  login: (credentials) => api.post('/api/auth/admin/login', credentials),
  
  // Dashboard
  getOverview: () => api.get('/api/admin/overview'),
  getAnalytics: (params = {}) => api.get('/api/admin/analytics', { params }),

  // Products
  getProducts: () => api.get('/api/admin/products'),
  getProduct: (id) => api.get(`/api/admin/products/${id}`),
  createProduct: (product) => api.post('/api/admin/products', product),
  updateProduct: (id, product) => api.put(`/api/admin/products/${id}`, product),
  deleteProduct: (id) => api.delete(`/api/admin/products/${id}`),
  
  // Orders
  getOrders: () => api.get('/api/admin/orders'),
  getOrder: (id) => api.get(`/api/admin/orders/${id}`),
  updateOrderStatus: (id, status) => api.patch(`/api/admin/orders/${id}/status`, { status }),

  // Users
  getUsers: () => api.get('/api/admin/users'),
  getUser: (id) => api.get(`/api/admin/users/${id}`),
};

export default adminService;
