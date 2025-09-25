// API service for Supplier Web App
class SupplierApiService {
  constructor() {
    this.baseURL = 'http://localhost:5000/api';
    this.token = localStorage.getItem('supplier_token');
  }

  setAuthToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('supplier_token', token);
    } else {
      localStorage.removeItem('supplier_token');
    }
  }

  async makeRequest(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'API request failed');
      }
      
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Authentication methods
  async register(userData) {
    const response = await this.makeRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...userData, userType: 'SUPPLIER' }),
    });
    
    if (response.success && response.data.token) {
      this.setAuthToken(response.data.token);
    }
    
    return response;
  }

  async login(credentials) {
    const response = await this.makeRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    if (response.success && response.data.token) {
      this.setAuthToken(response.data.token);
    }
    
    return response;
  }

  async logout() {
    this.setAuthToken(null);
    return { success: true };
  }

  // Supplier Dashboard
  async getDashboard() {
    return this.makeRequest('/supplier/dashboard');
  }

  // Profile Management
  async getProfile() {
    return this.makeRequest('/supplier/profile');
  }

  async updateProfile(profileData) {
    return this.makeRequest('/supplier/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // Product Management
  async getProducts() {
    return this.makeRequest('/supplier/products');
  }

  async addProduct(productData) {
    return this.makeRequest('/supplier/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  }

  async updateProduct(productId, productData) {
    return this.makeRequest(`/supplier/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  }

  async deleteProduct(productId) {
    return this.makeRequest(`/supplier/products/${productId}`, {
      method: 'DELETE',
    });
  }

  // Order Management
  async getOrders(status = null, page = 1, limit = 10) {
    const statusParam = status ? `&status=${status}` : '';
    return this.makeRequest(`/supplier/orders?page=${page}&limit=${limit}${statusParam}`);
  }

  // Reports
  async getReports(startDate = null, endDate = null) {
    const dateParams = startDate && endDate ? `?startDate=${startDate}&endDate=${endDate}` : '';
    return this.makeRequest(`/supplier/reports${dateParams}`);
  }

  // Notifications
  async getNotifications() {
    return this.makeRequest('/notifications');
  }

  async markNotificationRead(notificationId) {
    return this.makeRequest(`/notifications/${notificationId}/read`, {
      method: 'PUT',
    });
  }

  async deleteNotification(notificationId) {
    return this.makeRequest(`/notifications/${notificationId}`, {
      method: 'DELETE',
    });
  }

  // Chat methods
  async getChats() {
    return this.makeRequest('/chats');
  }

  async getChatMessages(chatId) {
    return this.makeRequest(`/chats/${chatId}/messages`);
  }

  async sendMessage(chatId, content) {
    return this.makeRequest(`/chats/${chatId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  // File Upload
  async uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);

    return this.makeRequest('/upload', {
      method: 'POST',
      headers: {
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
      },
      body: formData,
    });
  }
}

export default new SupplierApiService();
