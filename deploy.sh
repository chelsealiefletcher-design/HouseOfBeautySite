#!/bin/bash

# Beauty Hub Platform Deployment Script
# This script helps you deploy your salon management platform with all required integrations

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_header() {
    echo -e "${BLUE}=========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}=========================================${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

# Function to validate email format
validate_email() {
    if [[ $1 =~ ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]]; then
        return 0
    else
        return 1
    fi
}

# Function to validate URL format
validate_url() {
    if [[ $1 =~ ^https?:// ]]; then
        return 0
    else
        return 1
    fi
}

# Function to prompt for input with validation
prompt_input() {
    local var_name="$1"
    local prompt_text="$2"
    local validation_type="$3"
    local is_required="$4"
    local value=""
    
    while true; do
        read -p "$prompt_text: " value
        
        if [ "$is_required" = "true" ] && [ -z "$value" ]; then
            print_error "This field is required. Please enter a value."
            continue
        fi
        
        if [ -n "$value" ]; then
            case $validation_type in
                "email")
                    if ! validate_email "$value"; then
                        print_error "Please enter a valid email address."
                        continue
                    fi
                    ;;
                "url")
                    if ! validate_url "$value"; then
                        print_error "Please enter a valid URL (starting with http:// or https://)."
                        continue
                    fi
                    ;;
                "stripe_key")
                    if [[ ! $value =~ ^(sk_live_|sk_test_) ]]; then
                        print_error "Stripe secret key should start with 'sk_live_' or 'sk_test_'."
                        continue
                    fi
                    ;;
                "stripe_public_key")
                    if [[ ! $value =~ ^(pk_live_|pk_test_) ]]; then
                        print_error "Stripe public key should start with 'pk_live_' or 'pk_test_'."
                        continue
                    fi
                    ;;
                "sendgrid_key")
                    if [[ ! $value =~ ^SG\. ]]; then
                        print_error "SendGrid API key should start with 'SG.'."
                        continue
                    fi
                    ;;
                "ga_id")
                    if [[ ! $value =~ ^G- ]]; then
                        print_error "Google Analytics Measurement ID should start with 'G-'."
                        continue
                    fi
                    ;;
            esac
        fi
        
        eval "$var_name='$value'"
        break
    done
}

# Initialize environment file
ENV_FILE=".env"

print_header "Beauty Hub Platform Deployment Setup"
echo
print_info "This script will help you set up your production environment variables."
print_info "You'll need accounts and API keys from Stripe, SendGrid, and Google Analytics."
echo

# Check if .env file exists
if [ -f "$ENV_FILE" ]; then
    print_warning "Environment file already exists."
    read -p "Do you want to overwrite it? (y/N): " overwrite
    if [[ ! $overwrite =~ ^[Yy]$ ]]; then
        print_info "Deployment cancelled."
        exit 0
    fi
fi

# Create new .env file
echo "# Beauty Hub Platform - Production Environment Variables" > "$ENV_FILE"
echo "# Generated on $(date)" >> "$ENV_FILE"
echo >> "$ENV_FILE"

print_header "Database Configuration"
echo
print_info "Setting up database environment variables..."

# Database URL (usually provided by hosting platform)
prompt_input DATABASE_URL "Enter your PostgreSQL database URL" "url" "true"
echo "DATABASE_URL=\"$DATABASE_URL\"" >> "$ENV_FILE"
echo >> "$ENV_FILE"

print_header "Stripe Payment Integration Setup"
echo
print_info "Stripe allows you to accept payments for salon bookings."
print_info "Get your API keys from: https://dashboard.stripe.com/apikeys"
echo

prompt_input STRIPE_SECRET_KEY "Enter your Stripe Secret Key (sk_live_... or sk_test_...)" "stripe_key" "true"
prompt_input VITE_STRIPE_PUBLIC_KEY "Enter your Stripe Publishable Key (pk_live_... or pk_test_...)" "stripe_public_key" "true"
prompt_input STRIPE_PRICE_ID "Enter your Stripe Price ID (for subscription pricing)" "none" "false"

echo "# Stripe Configuration" >> "$ENV_FILE"
echo "STRIPE_SECRET_KEY=\"$STRIPE_SECRET_KEY\"" >> "$ENV_FILE"
echo "VITE_STRIPE_PUBLIC_KEY=\"$VITE_STRIPE_PUBLIC_KEY\"" >> "$ENV_FILE"
if [ -n "$STRIPE_PRICE_ID" ]; then
    echo "STRIPE_PRICE_ID=\"$STRIPE_PRICE_ID\"" >> "$ENV_FILE"
fi
echo >> "$ENV_FILE"

print_header "SendGrid Email Integration Setup"
echo
print_info "SendGrid handles booking confirmations and appointment reminders."
print_info "Get your API key from: https://app.sendgrid.com/settings/api_keys"
echo

prompt_input SENDGRID_API_KEY "Enter your SendGrid API Key (SG.xxx)" "sendgrid_key" "true"

echo "# SendGrid Configuration" >> "$ENV_FILE"
echo "SENDGRID_API_KEY=\"$SENDGRID_API_KEY\"" >> "$ENV_FILE"
echo >> "$ENV_FILE"

print_header "Google Analytics Integration Setup"
echo
print_info "Google Analytics tracks user interactions and provides insights."
print_info "Get your Measurement ID from: https://analytics.google.com/"
print_info "Go to Admin > Property > Data Streams > Web > Measurement ID"
echo

prompt_input VITE_GA_MEASUREMENT_ID "Enter your Google Analytics Measurement ID (G-xxx)" "ga_id" "true"

echo "# Google Analytics Configuration" >> "$ENV_FILE"
echo "VITE_GA_MEASUREMENT_ID=\"$VITE_GA_MEASUREMENT_ID\"" >> "$ENV_FILE"
echo >> "$ENV_FILE"

print_header "Application Environment Setup"
echo

# Application environment
echo "# Application Environment" >> "$ENV_FILE"
echo "NODE_ENV=\"production\"" >> "$ENV_FILE"
echo "APP_ENV=\"production\"" >> "$ENV_FILE"
echo >> "$ENV_FILE"

print_success "Environment file created successfully!"
echo
print_info "Environment variables saved to: $ENV_FILE"

print_header "Pre-Deployment Checks"
echo

# Check Node.js version
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    print_success "Node.js version: $NODE_VERSION"
else
    print_error "Node.js is not installed. Please install Node.js 18 or higher."
    exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    print_success "npm version: $NPM_VERSION"
else
    print_error "npm is not installed."
    exit 1
fi

print_header "Installing Dependencies"
echo
print_info "Installing production dependencies..."
npm ci --only=production

print_header "Database Setup"
echo
print_info "Running database migrations..."

# Load environment variables
export $(grep -v '^#' "$ENV_FILE" | xargs)

# Run database migrations
if npm run db:push; then
    print_success "Database migrations completed successfully!"
else
    print_error "Database migration failed. Please check your DATABASE_URL and try again."
    exit 1
fi

print_header "Building Application"
echo
print_info "Building production bundle..."

if npm run build; then
    print_success "Application built successfully!"
else
    print_error "Build failed. Please check for errors and try again."
    exit 1
fi

print_header "Pre-Launch Validation"
echo

# Validate environment variables are accessible
print_info "Validating environment variables..."

if [ -z "$DATABASE_URL" ]; then
    print_error "DATABASE_URL is not set"
    exit 1
fi

if [ -z "$STRIPE_SECRET_KEY" ]; then
    print_error "STRIPE_SECRET_KEY is not set"
    exit 1
fi

if [ -z "$SENDGRID_API_KEY" ]; then
    print_error "SENDGRID_API_KEY is not set"
    exit 1
fi

if [ -z "$VITE_GA_MEASUREMENT_ID" ]; then
    print_error "VITE_GA_MEASUREMENT_ID is not set"
    exit 1
fi

print_success "All environment variables validated!"

print_header "Deployment Complete!"
echo
print_success "Your Beauty Hub Platform is ready for production!"
echo
print_info "Next steps:"
echo "  1. Upload your application files to your hosting provider"
echo "  2. Set the environment variables in your hosting platform"
echo "  3. Start your application with: npm start"
echo "  4. Test all integrations in production"
echo
print_info "Important files created:"
echo "  - $ENV_FILE (contains all your environment variables)"
echo "  - dist/ (production build files)"
echo
print_warning "Security reminders:"
echo "  - Never commit $ENV_FILE to version control"
echo "  - Use HTTPS in production"
echo "  - Regularly rotate your API keys"
echo "  - Monitor your Stripe dashboard for transactions"
echo "  - Check SendGrid delivery reports"
echo "  - Review Google Analytics data for insights"
echo
print_info "For support, refer to the integration documentation:"
echo "  - Stripe: https://stripe.com/docs"
echo "  - SendGrid: https://docs.sendgrid.com"
echo "  - Google Analytics: https://developers.google.com/analytics"
echo

print_success "Deployment script completed successfully!"