import { AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { useState, forwardRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface ValidationState {
  isValid: boolean;
  message?: string;
}

interface ValidatedInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  validation?: ValidationState;
  showValidIcon?: boolean;
  helpText?: string;
}

export const ValidatedInput = forwardRef<HTMLInputElement, ValidatedInputProps>(
  ({ 
    label, 
    validation, 
    showValidIcon = true, 
    helpText, 
    className, 
    ...props 
  }, ref) => {
    const hasError = validation && !validation.isValid && validation.message;
    const isValid = validation && validation.isValid;

    return (
      <div className="space-y-2">
        {label && (
          <Label 
            htmlFor={props.id} 
            className={cn(
              hasError && 'text-destructive',
              isValid && 'text-green-600 dark:text-green-400'
            )}
          >
            {label}
            {props.required && <span className="text-destructive ml-1">*</span>}
          </Label>
        )}
        
        <div className="relative">
          <Input
            ref={ref}
            className={cn(
              hasError && 'border-destructive focus-visible:ring-destructive',
              isValid && 'border-green-500 focus-visible:ring-green-500',
              (hasError || (isValid && showValidIcon)) && 'pr-10',
              className
            )}
            {...props}
          />
          
          {hasError && (
            <AlertCircle 
              className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-destructive" 
              data-testid="icon-validation-error"
            />
          )}
          
          {isValid && showValidIcon && (
            <CheckCircle 
              className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-600" 
              data-testid="icon-validation-success"
            />
          )}
        </div>
        
        {helpText && !hasError && (
          <p className="text-xs text-muted-foreground">{helpText}</p>
        )}
        
        {hasError && (
          <p 
            className="text-xs text-destructive flex items-center gap-1" 
            data-testid="text-validation-error"
          >
            <AlertCircle className="w-3 h-3" />
            {validation.message}
          </p>
        )}
      </div>
    );
  }
);

ValidatedInput.displayName = 'ValidatedInput';

// Password input with strength indicator
interface PasswordInputProps extends Omit<ValidatedInputProps, 'type'> {
  showStrengthIndicator?: boolean;
  onStrengthChange?: (strength: number) => void;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ 
    showStrengthIndicator = true, 
    onStrengthChange,
    onChange,
    validation,
    ...props 
  }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const [strength, setStrength] = useState(0);

    const calculatePasswordStrength = (password: string): number => {
      let score = 0;
      
      // Length
      if (password.length >= 8) score += 25;
      if (password.length >= 12) score += 10;
      
      // Character types
      if (/[a-z]/.test(password)) score += 15;
      if (/[A-Z]/.test(password)) score += 15;
      if (/\d/.test(password)) score += 15;
      if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 20;
      
      return Math.min(100, score);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newStrength = calculatePasswordStrength(e.target.value);
      setStrength(newStrength);
      onStrengthChange?.(newStrength);
      onChange?.(e);
    };

    const getStrengthColor = (strength: number): string => {
      if (strength < 40) return 'bg-red-500';
      if (strength < 70) return 'bg-yellow-500';
      return 'bg-green-500';
    };

    const getStrengthText = (strength: number): string => {
      if (strength < 40) return 'Weak';
      if (strength < 70) return 'Medium';
      return 'Strong';
    };

    return (
      <div className="space-y-2">
        <ValidatedInput
          {...props}
          ref={ref}
          type={showPassword ? 'text' : 'password'}
          onChange={handleChange}
          validation={validation}
          className={cn(
            'pr-20', // Extra space for both icons
            props.className
          )}
        />
        
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-10 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          data-testid="button-toggle-password"
          tabIndex={-1}
        >
          {showPassword ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
        
        {showStrengthIndicator && props.value && (
          <div className="space-y-1" data-testid="password-strength">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Password strength</span>
              <span className={cn(
                'text-xs font-medium',
                strength < 40 && 'text-red-600',
                strength >= 40 && strength < 70 && 'text-yellow-600',
                strength >= 70 && 'text-green-600'
              )}>
                {getStrengthText(strength)}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-1">
              <div
                className={cn(
                  'h-1 rounded-full transition-all duration-300',
                  getStrengthColor(strength)
                )}
                style={{ width: `${strength}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

// Common validation functions
export const validators = {
  email: (value: string): ValidationState => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return {
      isValid: emailRegex.test(value),
      message: emailRegex.test(value) ? undefined : 'Please enter a valid email address',
    };
  },
  
  required: (value: string): ValidationState => ({
    isValid: value.trim().length > 0,
    message: value.trim().length > 0 ? undefined : 'This field is required',
  }),
  
  minLength: (min: number) => (value: string): ValidationState => ({
    isValid: value.length >= min,
    message: value.length >= min ? undefined : `Must be at least ${min} characters`,
  }),
  
  maxLength: (max: number) => (value: string): ValidationState => ({
    isValid: value.length <= max,
    message: value.length <= max ? undefined : `Must be no more than ${max} characters`,
  }),
  
  phone: (value: string): ValidationState => {
    const phoneRegex = /^[\+]?[\d\s\-\(\)]{10,}$/;
    return {
      isValid: phoneRegex.test(value),
      message: phoneRegex.test(value) ? undefined : 'Please enter a valid phone number',
    };
  },
  
  url: (value: string): ValidationState => {
    try {
      new URL(value);
      return { isValid: true };
    } catch {
      return {
        isValid: false,
        message: 'Please enter a valid URL',
      };
    }
  },
  
  password: (value: string): ValidationState => {
    const hasMinLength = value.length >= 8;
    const hasLetter = /[a-zA-Z]/.test(value);
    const hasNumber = /\d/.test(value);
    
    if (!hasMinLength) {
      return {
        isValid: false,
        message: 'Password must be at least 8 characters',
      };
    }
    
    if (!hasLetter) {
      return {
        isValid: false,
        message: 'Password must contain at least one letter',
      };
    }
    
    if (!hasNumber) {
      return {
        isValid: false,
        message: 'Password must contain at least one number',
      };
    }
    
    return { isValid: true };
  },
  
  confirmPassword: (password: string) => (confirmPassword: string): ValidationState => ({
    isValid: password === confirmPassword,
    message: password === confirmPassword ? undefined : 'Passwords do not match',
  }),
};