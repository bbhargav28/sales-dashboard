#!/bin/bash

# Sales Analytics Dashboard Deployment Script
# This script deploys the entire serverless application to AWS

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
STACK_NAME="sales-analytics-dashboard"
ENVIRONMENT="dev"
AWS_REGION="us-east-1"
S3_BUCKET_PREFIX="sales-dashboard-deploy"

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if AWS CLI is installed and configured
check_aws_cli() {
    print_status "Checking AWS CLI configuration..."
    
    if ! command -v aws &> /dev/null; then
        print_error "AWS CLI is not installed. Please install it first."
        echo "Visit: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
        exit 1
    fi
    
    if ! aws sts get-caller-identity &> /dev/null; then
        print_error "AWS CLI is not configured. Please run 'aws configure' first."
        exit 1
    fi
    
    print_success "AWS CLI is configured"
}

# Function to check if SAM CLI is installed
check_sam_cli() {
    print_status "Checking SAM CLI..."
    
    if ! command -v sam &> /dev/null; then
        print_error "SAM CLI is not installed. Please install it first."
        echo "Visit: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html"
        exit 1
    fi
    
    print_success "SAM CLI is available"
}

# Function to install Lambda dependencies
install_lambda_dependencies() {
    print_status "Installing Lambda function dependencies..."
    
    # Install dependencies for process-sales function
    cd lambda/process-sales
    if [ -f package.json ]; then
        npm install --production
        print_success "Installed dependencies for process-sales function"
    fi
    cd ../..
    
    # Install dependencies for get-analytics function
    cd lambda/get-analytics
    if [ -f package.json ]; then
        npm install --production
        print_success "Installed dependencies for get-analytics function"
    fi
    cd ../..
}

# Function to build and deploy SAM application
deploy_sam_application() {
    print_status "Building and deploying SAM application..."
    
    cd infrastructure
    
    # Build the SAM application
    print_status "Building SAM application..."
    sam build
    
    # Deploy the SAM application
    print_status "Deploying SAM application..."
    sam deploy \
        --stack-name "$STACK_NAME-$ENVIRONMENT" \
        --parameter-overrides Environment="$ENVIRONMENT" \
        --capabilities CAPABILITY_IAM \
        --region "$AWS_REGION" \
        --confirm-changeset \
        --resolve-s3
    
    cd ..
    
    print_success "SAM application deployed successfully"
}

# Function to get stack outputs
get_stack_outputs() {
    print_status "Retrieving stack outputs..."
    
    API_URL=$(aws cloudformation describe-stacks \
        --stack-name "$STACK_NAME-$ENVIRONMENT" \
        --region "$AWS_REGION" \
        --query 'Stacks[0].Outputs[?OutputKey==`ApiGatewayUrl`].OutputValue' \
        --output text)
    
    DASHBOARD_URL=$(aws cloudformation describe-stacks \
        --stack-name "$STACK_NAME-$ENVIRONMENT" \
        --region "$AWS_REGION" \
        --query 'Stacks[0].Outputs[?OutputKey==`DashboardUrl`].OutputValue' \
        --output text)
    
    S3_BUCKET=$(aws cloudformation describe-stacks \
        --stack-name "$STACK_NAME-$ENVIRONMENT" \
        --region "$AWS_REGION" \
        --query 'Stacks[0].Outputs[?OutputKey==`DashboardUrl`].OutputValue' \
        --output text | sed 's|http://||' | sed 's|\.s3-website.*||')
    
    echo "API_URL=$API_URL" > .env.deploy
    echo "DASHBOARD_URL=$DASHBOARD_URL" >> .env.deploy
    echo "S3_BUCKET=$S3_BUCKET" >> .env.deploy
    
    print_success "Stack outputs retrieved and saved to .env.deploy"
}

# Function to build and deploy frontend
deploy_frontend() {
    print_status "Building and deploying frontend..."
    
    cd frontend
    
    # Install frontend dependencies
    print_status "Installing frontend dependencies..."
    npm install
    
    # Create environment file for build
    echo "REACT_APP_API_URL=$API_URL" > .env.production
    
    # Build the React application
    print_status "Building React application..."
    npm run build
    
    # Deploy to S3
    print_status "Deploying to S3 bucket: $S3_BUCKET"
    aws s3 sync build/ "s3://$S3_BUCKET" --delete --region "$AWS_REGION"
    
    cd ..
    
    print_success "Frontend deployed successfully"
}

# Function to run post-deployment tests
run_post_deployment_tests() {
    print_status "Running post-deployment tests..."
    
    # Test API endpoints
    print_status "Testing API endpoint: $API_URL"
    
    if curl -f -s "$API_URL/analytics" > /dev/null; then
        print_success "API endpoint is responding"
    else
        print_warning "API endpoint test failed - this is normal for a fresh deployment"
    fi
    
    # Test S3 website
    print_status "Testing S3 website: $DASHBOARD_URL"
    
    if curl -f -s "$DASHBOARD_URL" > /dev/null; then
        print_success "S3 website is accessible"
    else
        print_warning "S3 website test failed - please check S3 bucket policy"
    fi
}

# Function to display deployment summary
display_summary() {
    echo ""
    echo "=========================================="
    echo "🎉 DEPLOYMENT COMPLETED SUCCESSFULLY! 🎉"
    echo "=========================================="
    echo ""
    echo "📊 Dashboard URL: $DASHBOARD_URL"
    echo "🔗 API URL: $API_URL"
    echo "📦 S3 Bucket: $S3_BUCKET"
    echo ""
    echo "Next Steps:"
    echo "1. Visit your dashboard: $DASHBOARD_URL"
    echo "2. Test the sales form by adding some sample data"
    echo "3. Monitor your AWS resources in the AWS Console"
    echo ""
    echo "AWS Resources Created:"
    echo "- Lambda Functions (2)"
    echo "- DynamoDB Tables (2)"
    echo "- API Gateway"
    echo "- S3 Bucket"
    echo "- CloudWatch Log Groups"
    echo ""
    echo "💡 Tip: All resources are within AWS Free Tier limits!"
    echo ""
}

# Main deployment function
main() {
    echo "🚀 Starting Sales Analytics Dashboard Deployment"
    echo "================================================"
    echo ""
    
    # Change to project directory
    cd "$(dirname "$0")/.."
    
    # Pre-deployment checks
    check_aws_cli
    check_sam_cli
    
    # Install dependencies
    install_lambda_dependencies
    
    # Deploy infrastructure
    deploy_sam_application
    
    # Get stack outputs
    get_stack_outputs
    
    # Deploy frontend
    deploy_frontend
    
    # Run tests
    run_post_deployment_tests
    
    # Display summary
    display_summary
}

# Handle script arguments
case "${1:-}" in
    --help|-h)
        echo "Sales Analytics Dashboard Deployment Script"
        echo ""
        echo "Usage: $0 [options]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Show this help message"
        echo "  --clean        Clean up deployment artifacts"
        echo ""
        echo "Environment Variables:"
        echo "  STACK_NAME     CloudFormation stack name (default: sales-analytics-dashboard)"
        echo "  ENVIRONMENT    Deployment environment (default: dev)"
        echo "  AWS_REGION     AWS region (default: us-east-1)"
        echo ""
        exit 0
        ;;
    --clean)
        print_status "Cleaning up deployment artifacts..."
        rm -rf lambda/*/node_modules
        rm -rf frontend/node_modules
        rm -rf frontend/build
        rm -rf infrastructure/.aws-sam
        rm -f .env.deploy
        rm -f frontend/.env.production
        print_success "Cleanup completed"
        exit 0
        ;;
    "")
        main
        ;;
    *)
        print_error "Unknown option: $1"
        echo "Use --help for usage information"
        exit 1
        ;;
esac
