import axios from 'axios';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com/dev';

// Create axios instance with default configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method.toUpperCase()} request to: ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`Response received from ${response.config.url}:`, response.status);
    return response;
  },
  (error) => {
    console.error('Response error:', error.response?.data || error.message);
    
    // Handle different error scenarios
    if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout - please try again');
    }
    
    if (!error.response) {
      throw new Error('Network error - please check your connection');
    }
    
    if (error.response.status >= 500) {
      throw new Error('Server error - please try again later');
    }
    
    throw error;
  }
);

/**
 * Submit a new sales transaction
 * @param {Object} saleData - Sale data containing product, quantity, and price
 * @returns {Promise<Object>} Response from the API
 */
export const submitSale = async (saleData) => {
  try {
    console.log('Submitting sale:', saleData);
    
    const response = await api.post('/sales', saleData);
    
    if (response.data) {
      console.log('Sale submitted successfully:', response.data);
      return response.data;
    }
    
    throw new Error('Invalid response from server');
  } catch (error) {
    console.error('Error submitting sale:', error);
    throw error;
  }
};

/**
 * Fetch analytics data from the API
 * @param {string} type - Type of analytics to fetch (optional)
 * @returns {Promise<Object>} Analytics data
 */
export const fetchAnalytics = async (type = 'all') => {
  try {
    console.log(`Fetching analytics data (type: ${type})`);
    
    const response = await api.get('/analytics', {
      params: { type }
    });
    
    if (response.data && response.data.success) {
      console.log('Analytics data fetched successfully');
      return response.data.data;
    }
    
    throw new Error('Invalid analytics response from server');
  } catch (error) {
    console.error('Error fetching analytics:', error);
    throw error;
  }
};

/**
 * Fetch specific analytics type
 * @param {string} analyticsType - Type of analytics (overview, products, trends, recent)
 * @returns {Promise<Object>} Specific analytics data
 */
export const fetchSpecificAnalytics = async (analyticsType) => {
  try {
    console.log(`Fetching ${analyticsType} analytics`);
    
    const response = await api.get('/analytics', {
      params: { type: analyticsType }
    });
    
    if (response.data && response.data.success) {
      console.log(`${analyticsType} analytics fetched successfully`);
      return response.data.data;
    }
    
    throw new Error(`Invalid ${analyticsType} analytics response from server`);
  } catch (error) {
    console.error(`Error fetching ${analyticsType} analytics:`, error);
    throw error;
  }
};

/**
 * Health check for the API
 * @returns {Promise<boolean>} API health status
 */
export const checkApiHealth = async () => {
  try {
    const response = await api.get('/analytics?type=overview');
    return response.status === 200;
  } catch (error) {
    console.error('API health check failed:', error);
    return false;
  }
};

/**
 * Generate sample sales data for testing
 * @returns {Array<Object>} Array of sample sales transactions
 */
export const generateSampleData = () => {
  const products = [
    { name: 'iPhone 15 Pro', price: 999 },
    { name: 'MacBook Air M2', price: 1199 },
    { name: 'AirPods Pro', price: 249 },
    { name: 'iPad Air', price: 599 },
    { name: 'Apple Watch Series 9', price: 399 },
    { name: 'Samsung Galaxy S24', price: 899 },
    { name: 'Dell XPS 13', price: 1099 },
    { name: 'Sony WH-1000XM5', price: 399 },
    { name: 'Nintendo Switch', price: 299 },
    { name: 'Tesla Model 3', price: 35000 }
  ];

  const sampleTransactions = [];
  
  for (let i = 0; i < 20; i++) {
    const product = products[Math.floor(Math.random() * products.length)];
    const quantity = Math.floor(Math.random() * 5) + 1;
    const priceVariation = 0.8 + Math.random() * 0.4; // ±20% price variation
    
    sampleTransactions.push({
      product: product.name,
      quantity: quantity,
      price: Math.round(product.price * priceVariation * 100) / 100
    });
  }
  
  return sampleTransactions;
};

/**
 * Submit multiple sales transactions (for testing)
 * @param {Array<Object>} salesData - Array of sales transactions
 * @returns {Promise<Array>} Array of submission results
 */
export const submitMultipleSales = async (salesData) => {
  const results = [];
  
  for (const sale of salesData) {
    try {
      const result = await submitSale(sale);
      results.push({ success: true, data: result, sale });
      
      // Small delay between submissions to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      results.push({ success: false, error: error.message, sale });
    }
  }
  
  return results;
};

// Export API configuration for use in other components
export const apiConfig = {
  baseURL: API_BASE_URL,
  timeout: 30000
};

// Export default api instance
export default api;
