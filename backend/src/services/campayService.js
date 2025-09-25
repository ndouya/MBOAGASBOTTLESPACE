const axios = require('axios');

class CampayService {
  constructor() {
    this.baseURL = process.env.CAMPAY_BASE_URL || 'https://demo.campay.net/api';
    this.username = process.env.CAMPAY_APP_USERNAME;
    this.password = process.env.CAMPAY_APP_PASSWORD;
    this.environment = process.env.CAMPAY_ENVIRONMENT || 'DEV';
    this.token = null;
    this.tokenExpiry = null;
  }

  // Get authentication token
  async getToken() {
    try {
      if (this.token && this.tokenExpiry && new Date() < this.tokenExpiry) {
        return this.token;
      }

      const response = await axios.post(`${this.baseURL}/token/`, {
        username: this.username,
        password: this.password
      });

      if (response.data && response.data.token) {
        this.token = response.data.token;
        // Set expiry to 23 hours from now (tokens usually last 24 hours)
        this.tokenExpiry = new Date(Date.now() + 23 * 60 * 60 * 1000);
        return this.token;
      }

      throw new Error('Failed to get authentication token from Campay');
    } catch (error) {
      console.error('Campay authentication error:', error.response?.data || error.message);
      throw new Error('Campay authentication failed');
    }
  }

  // Initialize payment - implements processPayment() method from UML
  async initiatePayment(paymentData) {
    try {
      const token = await this.getToken();
      
      const {
        amount,
        currency = 'XAF',
        from, // Phone number
        description,
        external_reference, // Order ID or unique reference
        return_url,
        webhook_url
      } = paymentData;

      const payload = {
        amount: amount.toString(),
        currency,
        from,
        description,
        external_reference,
        return_url,
        webhook_url
      };

      const response = await axios.post(
        `${this.baseURL}/collect/`,
        payload,
        {
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data && response.data.reference) {
        return {
          success: true,
          reference: response.data.reference,
          ussd_code: response.data.ussd_code,
          operator: response.data.operator,
          payment_url: response.data.payment_url,
          status: response.data.status || 'PENDING'
        };
      }

      throw new Error('Invalid response from Campay payment initiation');
    } catch (error) {
      console.error('Campay payment initiation error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.detail || error.message
      };
    }
  }

  // Check payment status - implements checkStatus() method from UML
  async checkPaymentStatus(reference) {
    try {
      const token = await this.getToken();

      const response = await axios.get(
        `${this.baseURL}/transaction/${reference}/`,
        {
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data) {
        return {
          success: true,
          reference: response.data.reference,
          status: response.data.status,
          amount: response.data.amount,
          currency: response.data.currency,
          operator: response.data.operator,
          code: response.data.code,
          operator_reference: response.data.operator_reference,
          created_at: response.data.created_at,
          updated_at: response.data.updated_at
        };
      }

      throw new Error('Invalid response from Campay status check');
    } catch (error) {
      console.error('Campay status check error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.detail || error.message
      };
    }
  }

  // Get transaction history
  async getTransactionHistory(limit = 100, offset = 0) {
    try {
      const token = await this.getToken();

      const response = await axios.get(
        `${this.baseURL}/history/?limit=${limit}&offset=${offset}`,
        {
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data) {
        return {
          success: true,
          count: response.data.count,
          next: response.data.next,
          previous: response.data.previous,
          results: response.data.results
        };
      }

      throw new Error('Invalid response from Campay history');
    } catch (error) {
      console.error('Campay history error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.detail || error.message
      };
    }
  }

  // Validate webhook signature (for webhook security)
  validateWebhookSignature(payload, signature, secret) {
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');
    
    return signature === expectedSignature;
  }

  // Process webhook notification
  processWebhookNotification(webhookData) {
    try {
      const {
        reference,
        status,
        amount,
        currency,
        operator,
        code,
        operator_reference,
        external_reference
      } = webhookData;

      return {
        success: true,
        data: {
          campayReference: reference,
          status: status,
          amount: parseFloat(amount),
          currency,
          operator,
          code,
          operatorReference: operator_reference,
          externalReference: external_reference,
          timestamp: new Date()
        }
      };
    } catch (error) {
      console.error('Webhook processing error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get supported operators
  async getSupportedOperators() {
    try {
      const token = await this.getToken();

      const response = await axios.get(
        `${this.baseURL}/operators/`,
        {
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data) {
        return {
          success: true,
          operators: response.data
        };
      }

      throw new Error('Invalid response from Campay operators');
    } catch (error) {
      console.error('Campay operators error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.detail || error.message
      };
    }
  }

  // Format phone number for Campay (Cameroon format)
  formatPhoneNumber(phoneNumber) {
    // Remove any non-digit characters
    let cleaned = phoneNumber.replace(/\D/g, '');
    
    // Handle different formats
    if (cleaned.startsWith('237')) {
      return cleaned; // Already has country code
    } else if (cleaned.startsWith('6') && cleaned.length === 9) {
      return '237' + cleaned; // Add country code
    } else if (cleaned.startsWith('0') && cleaned.length === 10) {
      return '237' + cleaned.substring(1); // Remove leading 0 and add country code
    }
    
    return cleaned;
  }

  // Validate phone number for mobile money
  isValidMobileMoneyNumber(phoneNumber) {
    const formatted = this.formatPhoneNumber(phoneNumber);
    
    // Cameroon mobile money numbers start with 237 followed by 6XXXXXXXX
    const regex = /^2376[0-9]{8}$/;
    return regex.test(formatted);
  }
}

module.exports = new CampayService();
