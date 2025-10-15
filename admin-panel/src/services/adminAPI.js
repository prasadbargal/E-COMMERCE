import api from './api';

export const adminAPI = {
  // User management
  getUsers: (params = {}) => api.get('/admin/users', { params }),
  updateUserStatus: (userId, status) => api.patch(`/admin/users/${userId}/status`, { status }),
  getUserById: (userId) => api.get(`/admin/users/${userId}`),

  // Order management
  getOrders: (params = {}) => api.get('/admin/orders', { params }),
  updateOrderStatus: (orderId, status) => api.patch(`/admin/orders/${orderId}/status`, { status }),
  getOrderById: (orderId) => api.get(`/admin/orders/${orderId}`),

  // Product management
  getProducts: (params = {}) => api.get('/admin/products', { params }),
  createProduct: (productData) => api.post('/admin/products', productData),
  updateProduct: (productId, productData) => api.put(`/admin/products/${productId}`, productData),
  deleteProduct: (productId) => api.delete(`/admin/products/${productId}`),
  getProductById: (productId) => api.get(`/admin/products/${productId}`),

  // Analytics
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
  getSalesAnalytics: (params = {}) => api.get('/admin/analytics/sales', { params }),
};

export default adminAPI;
