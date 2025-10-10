const axios = require('axios');

const NKWA_PAY_API_KEY = process.env.NKWA_PAY_API_KEY || '78zmngiNttkiaiWLBBRA1';
const NKWA_PAY_BASE_URL = process.env.NKWA_PAY_BASE_URL || 'https://api.nkwapay.com/v1';

const nkwaPayClient = axios.create({
  baseURL: NKWA_PAY_BASE_URL,
  headers: {
    'Authorization': `Bearer ${NKWA_PAY_API_KEY}`,
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor for logging
nkwaPayClient.interceptors.request.use(
  (config) => {
    console.log(`[Nkwa Pay] ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('[Nkwa Pay] Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
nkwaPayClient.interceptors.response.use(
  (response) => {
    console.log(`[Nkwa Pay] Response: ${response.status}`);
    return response;
  },
  (error) => {
    console.error('[Nkwa Pay] Response error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

module.exports = nkwaPayClient;
