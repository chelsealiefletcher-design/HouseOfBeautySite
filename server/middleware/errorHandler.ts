import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export interface ApiError extends Error {
  status?: number;
  code?: string;
  details?: any;
}

export interface ErrorResponse {
  success: false;
  message: string;
  error?: {
    code?: string;
    details?: any;
    timestamp: string;
    requestId?: string;
  };
}

// Create a standardized error response
export function createErrorResponse(
  message: string,
  status: number = 500,
  code?: string,
  details?: any,
  requestId?: string
): ErrorResponse {
  return {
    success: false,
    message,
    error: {
      code,
      details,
      timestamp: new Date().toISOString(),
      requestId,
    },
  };
}

// User-friendly error messages mapping
const ERROR_MESSAGES = {
  // Authentication & Authorization
  '401': 'Please log in to access this feature',
  '403': 'You don\'t have permission to perform this action',
  'UNAUTHORIZED': 'Your session has expired. Please log in again',
  'FORBIDDEN': 'Access denied. Contact your administrator if you believe this is an error',
  
  // Not Found
  '404': 'The requested resource was not found',
  'NOT_FOUND': 'This item no longer exists or has been moved',
  'SALON_NOT_FOUND': 'Salon not found. It may have been deleted or you don\'t have access',
  'BOOKING_NOT_FOUND': 'Booking not found. It may have been cancelled or deleted',
  
  // Validation Errors
  'VALIDATION_ERROR': 'Please check the information you entered and try again',
  'INVALID_EMAIL': 'Please enter a valid email address',
  'INVALID_PHONE': 'Please enter a valid phone number',
  'SLUG_RESERVED': 'This website address is reserved. Please choose a different one',
  'DUPLICATE_ENTRY': 'This item already exists. Please use a different name or identifier',
  
  // Server Errors
  '500': 'We\'re experiencing technical difficulties. Please try again in a few moments',
  'DATABASE_ERROR': 'Unable to process your request due to a database issue',
  'EXTERNAL_SERVICE_ERROR': 'A third-party service is temporarily unavailable',
  
  // Rate Limiting
  '429': 'You\'re sending requests too quickly. Please wait a moment before trying again',
  'RATE_LIMIT_EXCEEDED': 'Too many requests. Please wait before trying again',
  
  // Payment Errors
  'PAYMENT_FAILED': 'Payment could not be processed. Please check your payment details',
  'INSUFFICIENT_FUNDS': 'Payment was declined due to insufficient funds',
  'CARD_EXPIRED': 'Your payment card has expired. Please update your payment method',
  
  // Business Logic Errors
  'BOOKING_CONFLICT': 'This time slot is no longer available. Please choose a different time',
  'SALON_INACTIVE': 'This salon is currently inactive and cannot accept bookings',
  'SERVICE_UNAVAILABLE': 'This service is temporarily unavailable',
  
  // Default fallback
  'UNKNOWN_ERROR': 'Something went wrong. Please try again or contact support if the problem persists',
} as const;

// Get user-friendly error message
export function getUserFriendlyMessage(
  error: any,
  fallbackMessage = ERROR_MESSAGES.UNKNOWN_ERROR
): string {
  // Check for specific error codes first
  if (error.code && ERROR_MESSAGES[error.code as keyof typeof ERROR_MESSAGES]) {
    return ERROR_MESSAGES[error.code as keyof typeof ERROR_MESSAGES];
  }
  
  // Check for HTTP status codes
  if (error.status && ERROR_MESSAGES[error.status.toString() as keyof typeof ERROR_MESSAGES]) {
    return ERROR_MESSAGES[error.status.toString() as keyof typeof ERROR_MESSAGES];
  }
  
  // Check for common error patterns in message
  const message = error.message?.toLowerCase() || '';
  
  if (message.includes('unauthorized') || message.includes('token')) {
    return ERROR_MESSAGES.UNAUTHORIZED;
  }
  if (message.includes('forbidden') || message.includes('permission')) {
    return ERROR_MESSAGES.FORBIDDEN;
  }
  if (message.includes('not found')) {
    return ERROR_MESSAGES.NOT_FOUND;
  }
  if (message.includes('validation') || message.includes('invalid')) {
    return ERROR_MESSAGES.VALIDATION_ERROR;
  }
  if (message.includes('duplicate') || message.includes('already exists')) {
    return ERROR_MESSAGES.DUPLICATE_ENTRY;
  }
  if (message.includes('rate limit') || message.includes('too many')) {
    return ERROR_MESSAGES.RATE_LIMIT_EXCEEDED;
  }
  if (message.includes('database') || message.includes('connection')) {
    return ERROR_MESSAGES.DATABASE_ERROR;
  }
  
  return fallbackMessage;
}

// Enhanced error handling middleware
export function errorHandler(
  error: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Generate request ID for tracking
  const requestId = req.headers['x-request-id'] as string || 
                   `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Log error for debugging (in development show full details)
  console.error(`[${requestId}] Error:`, {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    userId: (req as any).user?.claims?.sub,
    timestamp: new Date().toISOString(),
  });

  // Handle Zod validation errors specifically
  if (error instanceof ZodError) {
    const validationErrors = error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
    }));
    
    res.status(400).json(createErrorResponse(
      'Please check the information you entered',
      400,
      'VALIDATION_ERROR',
      { validationErrors },
      requestId
    ));
    return;
  }

  // Handle different types of errors
  let status = error.status || 500;
  let code = error.code;
  let message = getUserFriendlyMessage(error);
  
  // Specific handling for common HTTP errors
  if (status === 401) {
    code = 'UNAUTHORIZED';
  } else if (status === 403) {
    code = 'FORBIDDEN';
  } else if (status === 404) {
    code = 'NOT_FOUND';
  } else if (status === 429) {
    code = 'RATE_LIMIT_EXCEEDED';
    // Add retry-after header for rate limiting
    res.set('Retry-After', '60');
  }

  // Don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  const details = isDevelopment ? {
    originalMessage: error.message,
    stack: error.stack?.split('\n').slice(0, 5), // First 5 lines of stack
    ...error.details,
  } : error.details;

  res.status(status).json(createErrorResponse(
    message,
    status,
    code,
    details,
    requestId
  ));
}

// Rate limiting error handler
export function handleRateLimit(req: Request, res: Response): void {
  const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  res.status(429).json(createErrorResponse(
    ERROR_MESSAGES.RATE_LIMIT_EXCEEDED,
    429,
    'RATE_LIMIT_EXCEEDED',
    {
      retryAfter: 60,
      limit: 'Please wait 1 minute before trying again',
    },
    requestId
  ));
}

// Create specific error types
export class ValidationError extends Error {
  constructor(message: string, public details?: any) {
    super(message);
    this.name = 'ValidationError';
    (this as any).status = 400;
    (this as any).code = 'VALIDATION_ERROR';
  }
}

export class NotFoundError extends Error {
  constructor(message: string, public details?: any) {
    super(message);
    this.name = 'NotFoundError';
    (this as any).status = 404;
    (this as any).code = 'NOT_FOUND';
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
    (this as any).status = 401;
    (this as any).code = 'UNAUTHORIZED';
  }
}

export class ForbiddenError extends Error {
  constructor(message: string = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
    (this as any).status = 403;
    (this as any).code = 'FORBIDDEN';
  }
}