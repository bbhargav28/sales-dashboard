# Sales Analytics Dashboard - Deployment Guide

This guide will walk you through deploying the Real-Time Sales Analytics Dashboard to AWS using serverless architecture.

## 🏗️ Architecture Overview

The dashboard uses a fully serverless architecture within AWS Free Tier limits:

- **Frontend**: React app hosted on S3 static website
- **API**: AWS API Gateway + Lambda functions
- **Database**: DynamoDB for sales data and analytics
- **Processing**: Lambda functions for real-time data processing
- **Monitoring**: CloudWatch for logs and metrics

## 📋 Prerequisites

### Required Tools

1. **AWS CLI** (v2.0+)
   ```bash
   # Install AWS CLI
   curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
   unzip awscliv2.zip
   sudo ./aws/install
   
   # Configure AWS CLI
   aws configure
   ```

2. **SAM CLI** (v1.0+)
   ```bash
   # Install SAM CLI (macOS)
   brew install aws-sam-cli
   
   # Install SAM CLI (Linux)
   pip install aws-sam-cli
   ```

3. **Node.js** (v18+)
   ```bash
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

### AWS Account Setup

1. **Create AWS Account** (if you don't have one)
   - Visit [AWS Console](https://aws.amazon.com/console/)
   - Sign up for a free account

2. **Create IAM User** (recommended for deployment)
   ```bash
   # Required permissions:
   - AWSLambdaFullAccess
   - AmazonDynamoDBFullAccess
   - AmazonS3FullAccess
   - AmazonAPIGatewayAdministrator
   - CloudFormationFullAccess
   - IAMFullAccess
   - CloudWatchFullAccess
   ```

3. **Configure AWS Credentials**
   ```bash
   aws configure
   # Enter your Access Key ID
   # Enter your Secret Access Key
   # Default region: us-east-1
   # Default output format: json
   ```

## 🚀 Quick Deployment

### Option 1: Automated Deployment (Recommended)

```bash
# Clone or navigate to the project directory
cd sales-analytics-dashboard

# Run the deployment script
./scripts/deploy.sh
```

The script will:
- ✅ Check prerequisites
- ✅ Install dependencies
- ✅ Deploy AWS infrastructure
- ✅ Build and deploy frontend
- ✅ Run post-deployment tests
- ✅ Display access URLs

### Option 2: Manual Deployment

#### Step 1: Deploy Infrastructure

```bash
cd infrastructure

# Install Lambda dependencies
cd ../lambda/process-sales && npm install --production && cd ../..
cd ../lambda/get-analytics && npm install --production && cd ../..

# Build and deploy SAM application
sam build
sam deploy --guided
```

#### Step 2: Deploy Frontend

```bash
cd frontend

# Install dependencies
npm install

# Get API URL from CloudFormation outputs
API_URL=$(aws cloudformation describe-stacks \
  --stack-name sales-analytics-dashboard-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiGatewayUrl`].OutputValue' \
  --output text)

# Create environment file
echo "REACT_APP_API_URL=$API_URL" > .env.production

# Build React app
npm run build

# Get S3 bucket name
S3_BUCKET=$(aws cloudformation describe-stacks \
  --stack-name sales-analytics-dashboard-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardUrl`].OutputValue' \
  --output text | sed 's|http://||' | sed 's|\.s3-website.*||')

# Deploy to S3
aws s3 sync build/ "s3://$S3_BUCKET" --delete
```

## 🔧 Configuration

### Environment Variables

The deployment script automatically configures these variables:

- `REACT_APP_API_URL`: API Gateway endpoint URL
- `SALES_TABLE`: DynamoDB table for transactions
- `ANALYTICS_TABLE`: DynamoDB table for analytics

### Custom Configuration

You can customize the deployment by setting environment variables:

```bash
export STACK_NAME="my-sales-dashboard"
export ENVIRONMENT="prod"
export AWS_REGION="us-west-2"

./scripts/deploy.sh
```

## 📊 Post-Deployment Setup

### 1. Access Your Dashboard

After deployment, you'll receive URLs for:
- **Dashboard**: `http://your-bucket.s3-website-us-east-1.amazonaws.com`
- **API**: `https://your-api-id.execute-api.us-east-1.amazonaws.com/dev`

### 2. Test the System

1. **Visit the dashboard URL**
2. **Add sample sales data** using the form
3. **Verify real-time updates** in the analytics

### 3. Monitor Resources

Check your AWS Console for:
- **Lambda Functions**: Monitor execution and logs
- **DynamoDB Tables**: View stored data
- **API Gateway**: Check request metrics
- **S3 Bucket**: Verify website hosting

## 💰 Cost Optimization

### Free Tier Limits

This application is designed to stay within AWS Free Tier:

| Service | Free Tier Limit | Usage |
|---------|----------------|-------|
| Lambda | 1M requests/month | ~2 functions |
| DynamoDB | 25GB storage, 25 RCU/WCU | 2 tables |
| S3 | 5GB storage, 20K GET requests | Static hosting |
| API Gateway | 1M requests/month | REST API |
| CloudWatch | Basic monitoring | Logs & metrics |

### Cost Monitoring

Set up billing alerts:

```bash
# Create billing alarm
aws cloudwatch put-metric-alarm \
  --alarm-name "SalesDashboard-BillingAlarm" \
  --alarm-description "Alert when charges exceed $5" \
  --metric-name EstimatedCharges \
  --namespace AWS/Billing \
  --statistic Maximum \
  --period 86400 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold
```

## 🔒 Security Best Practices

### 1. API Security

- API Gateway has CORS enabled for web access
- Lambda functions use least-privilege IAM roles
- DynamoDB tables use encryption at rest

### 2. S3 Security

- Bucket configured for static website hosting only
- Public read access limited to website files
- No sensitive data stored in frontend

### 3. Monitoring

- CloudWatch logs enabled for all Lambda functions
- API Gateway request logging enabled
- DynamoDB metrics monitored

## 🛠️ Troubleshooting

### Common Issues

#### 1. Deployment Fails

```bash
# Check AWS credentials
aws sts get-caller-identity

# Check SAM CLI version
sam --version

# Clean and retry
./scripts/deploy.sh --clean
./scripts/deploy.sh
```

#### 2. API Not Responding

```bash
# Check Lambda function logs
aws logs describe-log-groups --log-group-name-prefix "/aws/lambda/ProcessSales"

# Test API directly
curl -X GET "https://your-api-url/analytics"
```

#### 3. Frontend Not Loading

```bash
# Check S3 bucket policy
aws s3api get-bucket-policy --bucket your-bucket-name

# Verify website configuration
aws s3api get-bucket-website --bucket your-bucket-name
```

#### 4. CORS Issues

If you encounter CORS errors:

1. Check API Gateway CORS configuration
2. Verify the API URL in frontend environment variables
3. Clear browser cache and try again

### Debug Commands

```bash
# View CloudFormation stack events
aws cloudformation describe-stack-events --stack-name sales-analytics-dashboard-dev

# Check Lambda function configuration
aws lambda get-function --function-name ProcessSales-dev

# View DynamoDB table details
aws dynamodb describe-table --table-name SalesTransactions-dev
```

## 🔄 Updates and Maintenance

### Updating the Application

```bash
# Pull latest changes
git pull origin main

# Redeploy
./scripts/deploy.sh
```

### Monitoring Performance

```bash
# View Lambda metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=ProcessSales-dev \
  --start-time 2023-01-01T00:00:00Z \
  --end-time 2023-01-02T00:00:00Z \
  --period 3600 \
  --statistics Average
```

## 🗑️ Cleanup

To remove all AWS resources:

```bash
# Delete CloudFormation stack
aws cloudformation delete-stack --stack-name sales-analytics-dashboard-dev

# Empty and delete S3 bucket (if needed)
aws s3 rm s3://your-bucket-name --recursive
aws s3api delete-bucket --bucket your-bucket-name
```

## 📞 Support

### Getting Help

1. **Check the logs** in CloudWatch
2. **Review the troubleshooting section** above
3. **Verify AWS service limits** in your account
4. **Check AWS service health** at [status.aws.amazon.com](https://status.aws.amazon.com)

### Useful Resources

- [AWS SAM Documentation](https://docs.aws.amazon.com/serverless-application-model/)
- [AWS Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
- [DynamoDB Best Practices](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/best-practices.html)
- [React Deployment Guide](https://create-react-app.dev/docs/deployment/)

---

🎉 **Congratulations!** You now have a fully functional, real-time sales analytics dashboard running on AWS serverless architecture!
