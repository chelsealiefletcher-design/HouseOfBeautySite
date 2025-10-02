# Multi-Salon Beauty Management Platform

## Overview

This is a comprehensive multi-salon management platform designed for beauty and wellness businesses. The platform allows each salon to have its own branded website with custom domains while being centrally managed through a unified system. Built with a modern tech stack including React, TypeScript, Express, and PostgreSQL with Drizzle ORM.

The platform supports multiple business models (subscription, commission, or hybrid) and provides complete salon management capabilities including booking systems, customer management, staff scheduling, payment processing, and real-time analytics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development
- **UI Library**: Radix UI primitives with shadcn/ui components for consistent design
- **Styling**: Tailwind CSS with custom design tokens and dark mode support
- **State Management**: TanStack Query (React Query) for server state and caching
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **Analytics**: Google Analytics integration with custom event tracking

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints with role-based access control
- **Authentication**: Replit's OIDC authentication with session management
- **Development Auth**: Bypass system with seeded test users for development
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple

### Database Design
- **Database**: PostgreSQL with Neon serverless hosting
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema**: Comprehensive multi-tenant schema supporting:
  - User management with role-based permissions (super_admin, salon_admin, staff_member, customer)
  - Salon entities with custom branding and payment models
  - Service catalog with pricing and duration
  - Staff management with availability tracking
  - Customer profiles with booking history
  - Booking system with status tracking and notifications
  - Payment processing integration
  - Global settings with API keys (stripeSecretKey, stripePublicKey, sendGridApiKey) for platform-wide configuration

### Authentication & Authorization
- **Admin/Staff Auth**: Email/password authentication with bcrypt hashing (cost 12) for salon administrators and staff
- **Password Security**: Session regeneration on login prevents fixation attacks, rate limiting (5 attempts/15min) prevents brute force
- **Customer Auth**: Replit OIDC for production environments (optional future enhancement)
- **Development Auth**: Custom bypass system with pre-seeded test users for testing
- **Role-based Permissions**: Hierarchical permission system with context-aware access control (super_admin, salon_admin, staff_member, customer)
- **Session Management**: Secure session handling with PostgreSQL storage using connect-pg-simple
- **Login Flow**: Onboarding → password set → /admin/login → session created → dashboard access

### Payment Integration
- **Payment Processor**: Stripe integration for handling subscriptions and one-time payments
- **Configuration**: Database-first approach - Stripe keys stored in global_settings table with fallback to environment variables for platform portability
- **Mock Services**: Development-friendly mock services for Stripe and SendGrid
- **Payment Models**: Support for subscription-based, commission-based, and hybrid payment structures
- **Admin Configuration**: Platform admins can configure Stripe/SendGrid API keys via Admin Dashboard → Settings → Integrations tab

## External Dependencies

### Core Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Stripe**: Payment processing for subscriptions and booking payments
- **SendGrid**: Email service for notifications and communication
- **Google Analytics**: User behavior tracking and conversion analytics

### Development Tools
- **Replit Integration**: Specialized plugins for Replit development environment
- **Vite Plugins**: Runtime error overlay and development banner
- **TypeScript**: Full type safety across frontend and backend with shared schemas

### UI/UX Libraries
- **Radix UI**: Comprehensive set of accessible UI primitives
- **Tailwind CSS**: Utility-first CSS framework with custom configuration
- **Lucide React**: Modern icon library
- **date-fns**: Date manipulation and formatting utilities

### Additional Integrations
- **Wouter**: Lightweight routing solution
- **TanStack Query**: Server state management and caching
- **React Hook Form**: Form state management with validation
- **Zod**: Runtime type validation and schema definition