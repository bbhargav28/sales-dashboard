import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import './Dashboard.css';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

function Dashboard({ data, onRefresh }) {
  const { overview, products, trends, recent } = data;

  // Format currency
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  // Format date for trends
  const formatTrendData = (dailyTrends) => {
    return dailyTrends.map(item => ({
      ...item,
      date: new Date(item.date).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      })
    }));
  };

  // Prepare pie chart data for top products
  const pieChartData = products.topProducts.slice(0, 5).map((product, index) => ({
    name: product.product,
    value: product.totalSales,
    color: COLORS[index % COLORS.length]
  }));

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Sales Analytics Dashboard</h2>
        <button onClick={onRefresh} className="refresh-btn">
          🔄 Refresh
        </button>
      </div>

      {/* Overview Cards */}
      <div className="overview-cards">
        <div className="card overview-card">
          <div className="card-icon">💰</div>
          <div className="card-content">
            <h3>Total Sales</h3>
            <p className="metric-value">{formatCurrency(overview.totalSales)}</p>
            <span className="metric-label">All time revenue</span>
          </div>
        </div>

        <div className="card overview-card">
          <div className="card-icon">📦</div>
          <div className="card-content">
            <h3>Total Transactions</h3>
            <p className="metric-value">{overview.transactionCount.toLocaleString()}</p>
            <span className="metric-label">Orders processed</span>
          </div>
        </div>

        <div className="card overview-card">
          <div className="card-icon">📈</div>
          <div className="card-content">
            <h3>Growth Rate</h3>
            <p className={`metric-value ${trends.growthRate >= 0 ? 'positive' : 'negative'}`}>
              {trends.growthRate >= 0 ? '+' : ''}{trends.growthRate}%
            </p>
            <span className="metric-label">Week over week</span>
          </div>
        </div>

        <div className="card overview-card">
          <div className="card-icon">🛍️</div>
          <div className="card-content">
            <h3>Product Variety</h3>
            <p className="metric-value">{products.totalProducts}</p>
            <span className="metric-label">Unique products</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-grid">
        {/* Sales Trends Chart */}
        <div className="card chart-card">
          <h3>Sales Trends (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={formatTrendData(trends.dailyTrends)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis tickFormatter={formatCurrency} />
              <Tooltip formatter={(value) => [formatCurrency(value), 'Sales']} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="totalSales" 
                stroke="#8884d8" 
                strokeWidth={2}
                dot={{ fill: '#8884d8' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top Products Bar Chart */}
        <div className="card chart-card">
          <h3>Top Products by Sales</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={products.topProducts.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="product" 
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis tickFormatter={formatCurrency} />
              <Tooltip formatter={(value) => [formatCurrency(value), 'Sales']} />
              <Bar dataKey="totalSales" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Product Distribution Pie Chart */}
        <div className="card chart-card">
          <h3>Sales Distribution (Top 5 Products)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieChartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [formatCurrency(value), 'Sales']} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Transactions */}
        <div className="card transactions-card">
          <h3>Recent Transactions</h3>
          <div className="transactions-list">
            {recent.recentTransactions.slice(0, 10).map((transaction) => (
              <div key={transaction.transactionId} className="transaction-item">
                <div className="transaction-product">
                  <strong>{transaction.product}</strong>
                  <span className="transaction-id">#{transaction.transactionId.slice(-8)}</span>
                </div>
                <div className="transaction-details">
                  <span className="quantity">Qty: {transaction.quantity}</span>
                  <span className="amount">{formatCurrency(transaction.totalAmount)}</span>
                </div>
                <div className="transaction-time">
                  {new Date(transaction.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Product Performance Table */}
      <div className="card table-card">
        <h3>Product Performance Summary</h3>
        <div className="table-container">
          <table className="performance-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Total Sales</th>
                <th>Quantity Sold</th>
                <th>Avg Price</th>
                <th>Transactions</th>
              </tr>
            </thead>
            <tbody>
              {products.topProducts.slice(0, 10).map((product, index) => (
                <tr key={product.product}>
                  <td>
                    <span className="rank">#{index + 1}</span>
                    {product.product}
                  </td>
                  <td className="sales-cell">{formatCurrency(product.totalSales)}</td>
                  <td>{product.totalQuantity.toLocaleString()}</td>
                  <td>{formatCurrency(product.averagePrice)}</td>
                  <td>{product.transactionCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
