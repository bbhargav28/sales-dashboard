const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

// Environment variables
const SALES_TABLE = process.env.SALES_TABLE || 'SalesTransactions';
const ANALYTICS_TABLE = process.env.ANALYTICS_TABLE || 'SalesAnalytics';

/**
 * AWS Lambda function to process sales transactions
 * Stores individual transactions and updates real-time analytics
 */
exports.handler = async (event) => {
    console.log('Processing sales data:', JSON.stringify(event, null, 2));
    
    try {
        // Parse the incoming sales data
        const salesData = JSON.parse(event.body);
        
        // Validate required fields
        const requiredFields = ['product', 'quantity', 'price'];
        for (const field of requiredFields) {
            if (!salesData[field]) {
                return {
                    statusCode: 400,
                    headers: {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    body: JSON.stringify({
                        error: `Missing required field: ${field}`
                    })
                };
            }
        }
        
        // Generate transaction ID and timestamp
        const transactionId = generateTransactionId();
        const timestamp = new Date().toISOString();
        const totalAmount = salesData.quantity * salesData.price;
        
        // Prepare transaction record
        const transaction = {
            transactionId,
            product: salesData.product,
            quantity: salesData.quantity,
            price: salesData.price,
            totalAmount,
            timestamp,
            date: timestamp.split('T')[0] // YYYY-MM-DD format for daily aggregation
        };
        
        // Store transaction in DynamoDB
        await storeTransaction(transaction);
        
        // Update real-time analytics
        await updateAnalytics(transaction);
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Sales transaction processed successfully',
                transactionId,
                totalAmount
            })
        };
        
    } catch (error) {
        console.error('Error processing sales data:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Internal server error',
                message: error.message
            })
        };
    }
};

/**
 * Store individual transaction in DynamoDB
 */
async function storeTransaction(transaction) {
    const params = {
        TableName: SALES_TABLE,
        Item: transaction
    };
    
    await dynamodb.put(params).promise();
    console.log('Transaction stored:', transaction.transactionId);
}

/**
 * Update real-time analytics aggregations
 */
async function updateAnalytics(transaction) {
    const { product, totalAmount, date } = transaction;
    
    // Update daily totals
    await updateDailyTotals(date, totalAmount);
    
    // Update product analytics
    await updateProductAnalytics(product, totalAmount, transaction.quantity);
    
    // Update overall analytics
    await updateOverallAnalytics(totalAmount);
}

/**
 * Update daily sales totals
 */
async function updateDailyTotals(date, amount) {
    const params = {
        TableName: ANALYTICS_TABLE,
        Key: {
            analyticsType: 'DAILY_TOTAL',
            analyticsKey: date
        },
        UpdateExpression: 'ADD totalSales :amount, transactionCount :count SET lastUpdated = :timestamp',
        ExpressionAttributeValues: {
            ':amount': amount,
            ':count': 1,
            ':timestamp': new Date().toISOString()
        }
    };
    
    await dynamodb.update(params).promise();
}

/**
 * Update product-specific analytics
 */
async function updateProductAnalytics(product, amount, quantity) {
    const params = {
        TableName: ANALYTICS_TABLE,
        Key: {
            analyticsType: 'PRODUCT',
            analyticsKey: product
        },
        UpdateExpression: 'ADD totalSales :amount, totalQuantity :quantity, transactionCount :count SET lastUpdated = :timestamp',
        ExpressionAttributeValues: {
            ':amount': amount,
            ':quantity': quantity,
            ':count': 1,
            ':timestamp': new Date().toISOString()
        }
    };
    
    await dynamodb.update(params).promise();
}

/**
 * Update overall analytics
 */
async function updateOverallAnalytics(amount) {
    const params = {
        TableName: ANALYTICS_TABLE,
        Key: {
            analyticsType: 'OVERALL',
            analyticsKey: 'TOTAL'
        },
        UpdateExpression: 'ADD totalSales :amount, transactionCount :count SET lastUpdated = :timestamp',
        ExpressionAttributeValues: {
            ':amount': amount,
            ':count': 1,
            ':timestamp': new Date().toISOString()
        }
    };
    
    await dynamodb.update(params).promise();
}

/**
 * Generate unique transaction ID
 */
function generateTransactionId() {
    return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
