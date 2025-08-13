const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

// Environment variables
const ANALYTICS_TABLE = process.env.ANALYTICS_TABLE || 'SalesAnalytics';
const SALES_TABLE = process.env.SALES_TABLE || 'SalesTransactions';

/**
 * AWS Lambda function to retrieve sales analytics
 * Returns aggregated sales data for the dashboard
 */
exports.handler = async (event) => {
    console.log('Retrieving analytics data:', JSON.stringify(event, null, 2));
    
    try {
        const queryParams = event.queryStringParameters || {};
        const analyticsType = queryParams.type || 'all';
        
        let analyticsData = {};
        
        switch (analyticsType) {
            case 'overview':
                analyticsData = await getOverviewAnalytics();
                break;
            case 'products':
                analyticsData = await getProductAnalytics();
                break;
            case 'trends':
                analyticsData = await getTrendsAnalytics();
                break;
            case 'recent':
                analyticsData = await getRecentTransactions();
                break;
            default:
                analyticsData = await getAllAnalytics();
        }
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
            },
            body: JSON.stringify({
                success: true,
                data: analyticsData,
                timestamp: new Date().toISOString()
            })
        };
        
    } catch (error) {
        console.error('Error retrieving analytics:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: false,
                error: 'Failed to retrieve analytics',
                message: error.message
            })
        };
    }
};

/**
 * Get overview analytics (total sales, transaction count)
 */
async function getOverviewAnalytics() {
    const params = {
        TableName: ANALYTICS_TABLE,
        Key: {
            analyticsType: 'OVERALL',
            analyticsKey: 'TOTAL'
        }
    };
    
    const result = await dynamodb.get(params).promise();
    
    return {
        totalSales: result.Item?.totalSales || 0,
        transactionCount: result.Item?.transactionCount || 0,
        lastUpdated: result.Item?.lastUpdated || null
    };
}

/**
 * Get product analytics (top products by sales)
 */
async function getProductAnalytics() {
    const params = {
        TableName: ANALYTICS_TABLE,
        FilterExpression: 'analyticsType = :type',
        ExpressionAttributeValues: {
            ':type': 'PRODUCT'
        }
    };
    
    const result = await dynamodb.scan(params).promise();
    
    // Sort products by total sales (descending)
    const products = result.Items.map(item => ({
        product: item.analyticsKey,
        totalSales: item.totalSales || 0,
        totalQuantity: item.totalQuantity || 0,
        transactionCount: item.transactionCount || 0,
        averagePrice: item.totalSales && item.totalQuantity ? 
            (item.totalSales / item.totalQuantity).toFixed(2) : 0,
        lastUpdated: item.lastUpdated
    })).sort((a, b) => b.totalSales - a.totalSales);
    
    return {
        topProducts: products.slice(0, 10), // Top 10 products
        totalProducts: products.length
    };
}

/**
 * Get trends analytics (daily sales over time)
 */
async function getTrendsAnalytics() {
    const params = {
        TableName: ANALYTICS_TABLE,
        FilterExpression: 'analyticsType = :type',
        ExpressionAttributeValues: {
            ':type': 'DAILY_TOTAL'
        }
    };
    
    const result = await dynamodb.scan(params).promise();
    
    // Sort by date and get last 30 days
    const dailyData = result.Items.map(item => ({
        date: item.analyticsKey,
        totalSales: item.totalSales || 0,
        transactionCount: item.transactionCount || 0,
        lastUpdated: item.lastUpdated
    })).sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Get last 30 days
    const last30Days = dailyData.slice(-30);
    
    // Calculate growth rate
    const growthRate = calculateGrowthRate(last30Days);
    
    return {
        dailyTrends: last30Days,
        growthRate,
        totalDays: dailyData.length
    };
}

/**
 * Get recent transactions
 */
async function getRecentTransactions() {
    const params = {
        TableName: SALES_TABLE,
        ScanIndexForward: false, // Sort in descending order
        Limit: 20 // Get last 20 transactions
    };
    
    const result = await dynamodb.scan(params).promise();
    
    // Sort by timestamp (most recent first)
    const recentTransactions = result.Items.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    ).slice(0, 20);
    
    return {
        recentTransactions: recentTransactions.map(item => ({
            transactionId: item.transactionId,
            product: item.product,
            quantity: item.quantity,
            price: item.price,
            totalAmount: item.totalAmount,
            timestamp: item.timestamp,
            date: item.date
        }))
    };
}

/**
 * Get all analytics data
 */
async function getAllAnalytics() {
    const [overview, products, trends, recent] = await Promise.all([
        getOverviewAnalytics(),
        getProductAnalytics(),
        getTrendsAnalytics(),
        getRecentTransactions()
    ]);
    
    return {
        overview,
        products,
        trends,
        recent
    };
}

/**
 * Calculate growth rate from daily trends
 */
function calculateGrowthRate(dailyData) {
    if (dailyData.length < 2) return 0;
    
    const firstWeek = dailyData.slice(0, 7);
    const lastWeek = dailyData.slice(-7);
    
    const firstWeekTotal = firstWeek.reduce((sum, day) => sum + day.totalSales, 0);
    const lastWeekTotal = lastWeek.reduce((sum, day) => sum + day.totalSales, 0);
    
    if (firstWeekTotal === 0) return 0;
    
    return ((lastWeekTotal - firstWeekTotal) / firstWeekTotal * 100).toFixed(2);
}
