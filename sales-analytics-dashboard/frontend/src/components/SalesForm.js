import React, { useState } from 'react';
import './SalesForm.css';

function SalesForm({ onSubmit }) {
  const [formData, setFormData] = useState({
    product: '',
    quantity: '',
    price: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  // Common product suggestions
  const productSuggestions = [
    'iPhone 15 Pro',
    'MacBook Air M2',
    'AirPods Pro',
    'iPad Air',
    'Apple Watch Series 9',
    'Samsung Galaxy S24',
    'Dell XPS 13',
    'Sony WH-1000XM5',
    'Nintendo Switch',
    'Tesla Model 3'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear message when user starts typing
    if (message) {
      setMessage(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.product.trim()) {
      setMessage({ type: 'error', text: 'Product name is required' });
      return;
    }
    
    if (!formData.quantity || formData.quantity <= 0) {
      setMessage({ type: 'error', text: 'Quantity must be greater than 0' });
      return;
    }
    
    if (!formData.price || formData.price <= 0) {
      setMessage({ type: 'error', text: 'Price must be greater than 0' });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const result = await onSubmit({
        product: formData.product.trim(),
        quantity: parseInt(formData.quantity),
        price: parseFloat(formData.price)
      });
      
      if (result.success) {
        setMessage({ 
          type: 'success', 
          text: `Sale recorded successfully! Total: $${(formData.quantity * formData.price).toFixed(2)}` 
        });
        
        // Reset form
        setFormData({
          product: '',
          quantity: '',
          price: ''
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: result.error || 'Failed to record sale' 
        });
      }
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: 'Network error. Please try again.' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProductSuggestion = (product) => {
    setFormData(prev => ({
      ...prev,
      product
    }));
  };

  const calculateTotal = () => {
    const quantity = parseFloat(formData.quantity) || 0;
    const price = parseFloat(formData.price) || 0;
    return (quantity * price).toFixed(2);
  };

  return (
    <div className="sales-form-container">
      <div className="card sales-form-card">
        <h2>📝 Record New Sale</h2>
        <p className="form-description">
          Add a new sales transaction to update your analytics in real-time
        </p>

        {message && (
          <div className={`message ${message.type}`}>
            {message.type === 'success' ? '✅' : '❌'} {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="sales-form">
          <div className="form-group">
            <label htmlFor="product">Product Name</label>
            <input
              type="text"
              id="product"
              name="product"
              value={formData.product}
              onChange={handleInputChange}
              placeholder="Enter product name"
              required
              disabled={isSubmitting}
            />
            
            {/* Product Suggestions */}
            <div className="product-suggestions">
              <p className="suggestions-label">Quick suggestions:</p>
              <div className="suggestions-grid">
                {productSuggestions.map((product) => (
                  <button
                    key={product}
                    type="button"
                    className="suggestion-btn"
                    onClick={() => handleProductSuggestion(product)}
                    disabled={isSubmitting}
                  >
                    {product}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="quantity">Quantity</label>
              <input
                type="number"
                id="quantity"
                name="quantity"
                value={formData.quantity}
                onChange={handleInputChange}
                placeholder="0"
                min="1"
                step="1"
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="form-group">
              <label htmlFor="price">Unit Price ($)</label>
              <input
                type="number"
                id="price"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                placeholder="0.00"
                min="0.01"
                step="0.01"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Total Calculation */}
          {formData.quantity && formData.price && (
            <div className="total-display">
              <strong>Total Amount: ${calculateTotal()}</strong>
            </div>
          )}

          <button 
            type="submit" 
            className="submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="spinner"></span>
                Recording Sale...
              </>
            ) : (
              <>
                💾 Record Sale
              </>
            )}
          </button>
        </form>

        <div className="form-footer">
          <p className="footer-text">
            💡 <strong>Tip:</strong> Sales are processed instantly and will appear in your dashboard within seconds
          </p>
        </div>
      </div>
    </div>
  );
}

export default SalesForm;
