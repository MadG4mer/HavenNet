import AsyncStorage from '@react-native-async-storage/async-storage';

// API base URL: set EXPO_PUBLIC_API_BASE_URL in .env (e.g. http://192.168.x.x:3000/api for LAN, https://yourapp.onrender.com/api for production)
const getDefaultBaseURL = () => {
  console.log("API BASE URL =", process.env.EXPO_PUBLIC_API_BASE_URL);
  const url = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.1.20:3000/api';
  return url.replace(/\/+$/, ''); // no trailing slash
};

class ApiService {
  constructor() {
    this.baseURL = getDefaultBaseURL();
  }

  getBaseURL() {
    return this.baseURL;
  }

  async getAuthToken() {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  async setAuthToken(token) {
    try {
      await AsyncStorage.setItem('authToken', token);
    } catch (error) {
      console.error('Error setting auth token:', error);
    }
  }

  async removeAuthToken() {
    try {
      await AsyncStorage.removeItem('authToken');
    } catch (error) {
      console.error('Error removing auth token:', error);
    }
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const token = await this.getAuthToken();

    console.log(`[API] Attempting request to: ${url}`);

    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      // Create an AbortController for fetch timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      try {
        const response = await fetch(url, {
          ...config,
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        console.log(`[API] Response from ${url}: ${response.status}`);

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        let data;

        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          // If not JSON, try to get text and create an error
          const text = await response.text();
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}, message: ${text}`);
          }
          // If it's a successful response but not JSON, return the text
          data = { message: text };
        }
        if (!response.ok) {
          console.log("FULL ERROR RESPONSE:", data);
          throw new Error(
            data?.message ||
            data?.error ||
            JSON.stringify(data) ||
            `HTTP error! status: ${response.status}`
          );
        }


        return data;
      } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
          console.error(`[API] Request timeout for ${url} (10s) - Backend may not be running or IP is incorrect`);
          throw new Error(`Cannot connect to backend at ${this.baseURL}. Make sure:\n1. Backend is running\n2. Phone is on same WiFi as computer\n3. IP address is correct`);
        }
        console.error(`[API] Request failed for ${url}:`, error.message);
        throw error;
      }
    } catch (error) {
      console.error('[API] Error:', error.message);
      throw error;
    }
  }

  // Auth methods
  async register(userData) {
    const response = await this.request('/auth/register', {
      method: 'POST',
      body: userData,
    });

    if (response.token) {
      await this.setAuthToken(response.token);
      console.log("Register successful, token saved");
    }
    return response;
  }

  async login(credentials) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: credentials,
    });

    if (response.token) {
      await this.setAuthToken(response.token);
    }
    console.log("Login response:", response);
    return response;
  }

  async logout() {
    await this.removeAuthToken();
  }

  async getCurrentUser() {
    return this.request('/auth/me');
  }

  async forgotPassword(email) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  }

  async updatePassword(passwords) {
    return this.request('/auth/update-password', {
      method: 'PUT',
      body: passwords,
    });
  }

  // User methods
  async getUserProfile() {
    return this.request('/users/profile');
  }

  async updateUserProfile(profileData) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: profileData,
    });
  }

  async updateUserLocation(locationData) {
    return this.request('/users/location', {
      method: 'PUT',
      body: locationData,
    });
  }

  async updateUserSettings(settings) {
    return this.request('/users/settings', {
      method: 'PUT',
      body: settings,
    });
  }

  async getUserStats() {
    return this.request('/users/stats');
  }

  async getNearbyUsers(radius = 5) {
    return this.request(`/users/nearby?radius=${radius}`);
  }

  async deactivateAccount() {
    return this.request('/users/deactivate', {
      method: 'PUT',
    });
  }

  async deleteAccount() {
    return this.request('/users/account', {
      method: 'DELETE',
    });
  }

  async registerDeviceToken(token, platform) {
    return this.request('/users/device-token', {
      method: 'POST',
      body: { token, platform },
    });
  }

  async removeDeviceToken(token) {
    return this.request('/users/device-token', {
      method: 'DELETE',
      body: { token },
    });
  }

  // Request methods
  async createRequest(requestData) {
    return this.request('/requests', {
      method: 'POST',
      body: requestData,
    });
  }

  async getNearbyRequests(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/requests/nearby?${queryString}`);
  }

  async getMyRequests(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/requests/my-requests?${queryString}`);
  }

  async getAcceptedRequests(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/requests/accepted?${queryString}`);
  }

  async getRequest(requestId) {
    return this.request(`/requests/${requestId}`);
  }

  async acceptRequest(requestId, message = '') {
    return this.request(`/requests/${requestId}/accept`, {
      method: 'POST',
      body: { message },
    });
  }

  async cancelAcceptance(requestId) {
    return this.request(`/requests/${requestId}/accept`, {
      method: 'DELETE',
    });
  }

  async updateRequestStatus(requestId, status, rating, feedback) {
    return this.request(`/requests/${requestId}/status`, {
      method: 'PUT',
      body: { status, rating, feedback },
    });
  }

  async deleteRequest(requestId) {
    return this.request(`/requests/${requestId}`, {
      method: 'DELETE',
    });
  }

  // Chat methods
  async getChats(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/chat?${queryString}`);
  }

  async getChat(chatId, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `/chat/${chatId}?${queryString}` : `/chat/${chatId}`;
    return this.request(url);
  }

  async sendMessage(chatId, messageData) {
    return this.request(`/chat/${chatId}/messages`, {
      method: 'POST',
      body: messageData,
    });
  }

  async markMessagesAsRead(chatId, messageIds = []) {
    return this.request(`/chat/${chatId}/read`, {
      method: 'PUT',
      body: { messageIds },
    });
  }

  async getChatForRequest(requestId, userId) {
    return this.request(`/chat/request/${requestId}/user/${userId}`);
  }

  // Location methods
  async updateLocation(locationData) {
    return this.request('/location', {
      method: 'PUT',
      body: locationData,
    });
  }

  async getCurrentLocation() {
    return this.request('/location');
  }

  async shareLocation(locationData) {
    return this.request('/location/share', {
      method: 'POST',
      body: locationData,
    });
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

export default new ApiService();