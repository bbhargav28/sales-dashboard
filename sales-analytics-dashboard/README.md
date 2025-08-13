# Real-Time Sales Analytics Dashboard

A serverless sales analytics dashboard built with AWS free tier services.

## Architecture

- **Frontend**: Static React dashboard hosted on S3
- **API**: AWS API Gateway + Lambda functions
- **Database**: DynamoDB for sales data and analytics
- **Processing**: Lambda functions for real-time data processing
- **Hosting**: S3 static website hosting

## AWS Services Used (Free Tier)

- AWS Lambda (1M requests/month)
- DynamoDB (25GB storage, 25 RCU/WCU)
- S3 (5GB storage, 20K GET requests)
- API Gateway (1M requests/month)
- CloudWatch (basic monitoring)

## Project Structure

```
sales-analytics-dashboard/
├── lambda/                 # AWS Lambda functions
│   ├── process-sales/     # Sales data processing
│   ├── get-analytics/     # Analytics retrieval
│   └── shared/            # Shared utilities
├── frontend/              # React dashboard
├── infrastructure/        # AWS CloudFormation/SAM templates
├── scripts/              # Deployment scripts
└── docs/                 # Documentation
```

## Features

- Real-time sales transaction processing
- Sales metrics dashboard (total sales, top products, trends)
- Responsive web interface
- Serverless architecture
- Cost-effective (free tier only)
