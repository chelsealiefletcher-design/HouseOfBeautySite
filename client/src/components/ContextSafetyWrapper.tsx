import { useState, useEffect, ReactNode } from "react";

interface ContextSafetyWrapperProps {
  children: ReactNode;
}

export function ContextSafetyWrapper({ children }: ContextSafetyWrapperProps) {
  const [isContextReady, setIsContextReady] = useState(false);
  
  useEffect(() => {
    // Small delay to ensure all providers are initialized
    const timer = setTimeout(() => {
      setIsContextReady(true);
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);
  
  if (!isContextReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center" data-testid="context-loading">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Initializing application...</p>
        </div>
      </div>
    );
  }
  
  return <>{children}</>;
}