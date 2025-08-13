import React, { useState, useEffect } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import SalesForm from './components/SalesForm';
import { fetchAnalytics, submitSale } from './utils/api';

function App() {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Fetch analytics data
  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await fetchAnalytics();
      setAnalyticsData(data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      console.error('Error loading analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  // Handle new sale submission
  const handleSaleSubmit = async (saleData) => {
    try {
      await submitSale(saleData);
      // Refresh analytics after successful sale
      setTimeout(() => {
        loadAnalytics();
      }, 1000); // Small delay to allow backend processing
      return { success: true };
    } catch (err) {
      console.error('Error submitting sale:', err);
      return { 
        success: false, 
        error: err.response?.data?.error || 'Failed to submit sale' 
      };
    }
  };

  // Load analytics on component mount
  useEffect(() => {
    loadAnalytics();
  }, []);

  // Auto-refresh analytics every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadAnalytics();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>📊 Real-Time Sales Analytics Dashboard</h1>
        <p className="subtitle">Powered by AWS Serverless Architecture</p>
        {lastUpdated && (
          <p className="last-updated">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        )}
      </header>

      <main className="App-main">
        {error && (
          <div className="error-banner">
            <p>⚠️ {error}</p>
            <button onClick={loadAnalytics} className="retry-button">
              Retry
            </button>
          </div>
        )}

        <div className="content-grid">
          <div className="sales-form-section">
            <SalesForm onSubmit={handleSaleSubmit} />
          </div>

          <div className="dashboard-section">
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading analytics data...</p>
              </div>
            ) : analyticsData ? (
              <Dashboard data={analyticsData} onRefresh={loadAnalytics} />
            ) : (
              <div className="no-data">
                <p>No analytics data available</p>
                <button onClick={loadAnalytics} className="refresh-button">
                  Load Data
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="App-footer">
        <p>
          Built with React, AWS Lambda, DynamoDB, and S3 | 
          <span className="tech-stack"> Free Tier Architecture</span>
        </p>
      </footer>
    </div>
  );
}

export default App;
