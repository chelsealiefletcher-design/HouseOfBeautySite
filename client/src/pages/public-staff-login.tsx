import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, LogIn, Sparkles, ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function PublicStaffLogin() {
  const params = useParams();
  const slug = params.slug;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Get and sanitize redirect parameter from URL (prevent open redirect)
  const urlParams = new URLSearchParams(window.location.search);
  const rawRedirect = urlParams.get('redirect');
  
  // Only allow internal paths that start with "/" and don't contain schemes
  const isValidRedirect = (url: string | null): boolean => {
    if (!url) return false;
    return url.startsWith('/') && !url.startsWith('//') && !url.includes('://');
  };
  
  const redirectUrl = isValidRedirect(rawRedirect) ? rawRedirect! : '/dashboard';
  
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");

  // Fetch salon data for branding
  const { data: salonData, isLoading: isSalonLoading } = useQuery({
    queryKey: ['/api/public/site', slug],
    enabled: !!slug,
  });

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleLogin = async (data: LoginFormData) => {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiRequest(`/api/auth/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        
        // Invalidate auth cache
        queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
        
        toast({
          title: "Welcome back!",
          description: "You have been successfully logged in.",
        });
        
        // Determine redirect based on role if no valid redirect provided
        let finalRedirect = redirectUrl;
        if (redirectUrl === '/dashboard' && result.user) {
          if (result.user.role === 'super_admin') {
            finalRedirect = '/admin';
          } else {
            finalRedirect = '/dashboard';
          }
        }
        
        // Redirect to specified URL or role-based default
        setTimeout(() => {
          setLocation(finalRedirect);
        }, 500);
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Login failed. Please check your credentials.");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSalonLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center px-4">
        <Card className="w-full max-w-md border-2" data-testid="loading-card">
          <CardHeader className="text-center space-y-4">
            <Skeleton className="h-16 w-16 mx-auto rounded-2xl" />
            <Skeleton className="h-8 w-48 mx-auto" />
            <Skeleton className="h-4 w-32 mx-auto" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const salon = (salonData as any)?.salon;
  const salonName = salon?.name || "Salon";
  const salonLogo = (salonData as any)?.site?.settings?.branding?.logo;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Back to salon link */}
        <Button
          variant="ghost"
          onClick={() => setLocation(`/site/${slug}`)}
          className="mb-4"
          data-testid="button-back-to-salon"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to {salonName}
        </Button>

        {/* Logo/Brand */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
            {salonLogo ? (
              <img 
                src={salonLogo} 
                alt={`${salonName} logo`} 
                className="w-12 h-12 object-contain"
                data-testid="salon-logo"
              />
            ) : (
              <Sparkles className="w-8 h-8 text-primary-foreground" />
            )}
          </div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="salon-name">
            {salonName}
          </h1>
          <p className="text-muted-foreground mt-1">Staff Portal</p>
        </div>

        <Card data-testid="login-card" className="border-2">
          <CardHeader className="text-center space-y-1">
            <CardTitle className="text-2xl font-bold" data-testid="login-title">
              Staff Login
            </CardTitle>
            <CardDescription data-testid="login-description">
              Sign in to manage bookings and services
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4" data-testid="error-alert">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          placeholder="your@email.com"
                          data-testid="input-email"
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            data-testid="input-password"
                            disabled={isLoading}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                            data-testid="button-toggle-password"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                  data-testid="button-login"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 mr-2" />
                      Sign In
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Need help? Contact your salon administrator
        </p>
      </div>
    </div>
  );
}
