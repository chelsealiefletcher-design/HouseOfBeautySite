import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Mail, ArrowLeft, Key, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";

const resetRequestSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

const resetConfirmSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ResetRequestFormData = z.infer<typeof resetRequestSchema>;
type ResetConfirmFormData = z.infer<typeof resetConfirmSchema>;

export function PublicSalonResetPassword() {
  const params = useParams();
  const [location] = useLocation();
  const slug = params.slug;
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [showPasswords, setShowPasswords] = useState({
    new: false,
    confirm: false,
  });

  // Check if this is a password reset confirmation (has token in URL)
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const resetToken = urlParams.get('token');
  const isConfirmation = !!resetToken;

  const requestForm = useForm<ResetRequestFormData>({
    resolver: zodResolver(resetRequestSchema),
    defaultValues: {
      email: "",
    },
  });

  const confirmForm = useForm<ResetConfirmFormData>({
    resolver: zodResolver(resetConfirmSchema),
    defaultValues: {
      token: resetToken || "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const handleResetRequest = async (data: ResetRequestFormData) => {
    if (!slug) return;
    
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest(`/api/salons/${slug}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess(result.message);
        requestForm.reset();
      } else {
        setError(result.message || "Failed to send reset email. Please try again.");
      }
    } catch (err) {
      console.error("Reset request error:", err);
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetConfirm = async (data: ResetConfirmFormData) => {
    if (!slug) return;
    
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest(`/api/salons/${slug}/auth/reset-password/confirm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: data.token,
          newPassword: data.newPassword,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess("Your password has been reset successfully! You can now log in with your new password.");
        confirmForm.reset();
        
        // Redirect to login after a short delay
        setTimeout(() => {
          window.location.href = `/site/${slug}/login`;
        }, 2000);
      } else {
        setError(result.message || "Failed to reset password. Please try again.");
      }
    } catch (err) {
      console.error("Reset confirm error:", err);
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Back to salon link */}
        <div className="flex items-center">
          <Link href={`/site/${slug}`} className="flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to salon
          </Link>
        </div>

        <Card data-testid="reset-card">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold" data-testid="reset-title">
              {isConfirmation ? "Set New Password" : "Reset Password"}
            </CardTitle>
            <CardDescription data-testid="reset-description">
              {isConfirmation 
                ? "Enter your new password below"
                : "Enter your email address and we'll send you a password reset link"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4" data-testid="error-alert">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="mb-4 border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-200" data-testid="success-alert">
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            {!isConfirmation ? (
              // Reset request form
              <Form {...requestForm}>
                <form onSubmit={requestForm.handleSubmit(handleResetRequest)} className="space-y-4">
                  <FormField
                    control={requestForm.control}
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

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                    data-testid="button-sendReset"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4 mr-2" />
                        Send Reset Link
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            ) : (
              // Reset confirmation form
              <Form {...confirmForm}>
                <form onSubmit={confirmForm.handleSubmit(handleResetConfirm)} className="space-y-4">
                  <FormField
                    control={confirmForm.control}
                    name="token"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reset Token</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Reset token from email"
                            data-testid="input-token"
                            disabled={isLoading}
                            readOnly={!!resetToken}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={confirmForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              {...field}
                              type={showPasswords.new ? "text" : "password"}
                              placeholder="At least 8 characters"
                              data-testid="input-newPassword"
                              disabled={isLoading}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                              disabled={isLoading}
                              data-testid="toggle-newPassword"
                            >
                              {showPasswords.new ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={confirmForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              {...field}
                              type={showPasswords.confirm ? "text" : "password"}
                              placeholder="Confirm your new password"
                              data-testid="input-confirmPassword"
                              disabled={isLoading}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                              disabled={isLoading}
                              data-testid="toggle-confirmPassword"
                            >
                              {showPasswords.confirm ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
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
                    data-testid="button-resetPassword"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Resetting...
                      </>
                    ) : (
                      <>
                        <Key className="w-4 h-4 mr-2" />
                        Reset Password
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            )}

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Remember your password?{" "}
                <Link 
                  href={`/site/${slug}/login`} 
                  className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                  data-testid="login-link"
                >
                  Sign in here
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}