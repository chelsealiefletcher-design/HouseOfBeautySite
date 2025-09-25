import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface DevUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  salonId?: string;
}

interface DevLoginResponse {
  users: DevUser[];
}

function getRoleColor(role: string) {
  switch (role) {
    case 'super_admin': return 'bg-red-500';
    case 'salon_admin': return 'bg-blue-500';
    case 'staff_member': return 'bg-green-500';
    case 'customer': return 'bg-gray-500';
    default: return 'bg-gray-500';
  }
}

function getRoleBadgeVariant(role: string) {
  switch (role) {
    case 'super_admin': return 'destructive';
    case 'salon_admin': return 'default';
    case 'staff_member': return 'secondary';
    case 'customer': return 'outline';
    default: return 'outline';
  }
}

// Safe toast function that works without context
function showToast(title: string, description: string, variant?: 'default' | 'destructive') {
  // Simple alert fallback - could be enhanced with better UI later
  alert(`${title}: ${description}`);
}

// Safe navigation function
function navigateTo(path: string) {
  window.location.href = path;
}

export default function DevLoginSafe() {
  const [devUsers, setDevUsers] = useState<DevUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Fetch dev users using direct API call
  useEffect(() => {
    const fetchDevUsers = async () => {
      try {
        const res = await fetch('/api/dev/users', { credentials: 'include' });
        if (res.ok) {
          const data: DevLoginResponse = await res.json();
          setDevUsers(data.users);
        } else {
          console.error('Failed to fetch dev users');
        }
      } catch (error) {
        console.error('Error fetching dev users:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDevUsers();
  }, []);

  // Safe login function using direct API call
  const handleLogin = async (userId: string) => {
    setIsLoggingIn(true);
    
    try {
      const res = await fetch('/api/dev/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
        credentials: 'include',
      });

      if (res.ok) {
        showToast(
          "Development Login Successful", 
          "You are now logged in as a development user."
        );
        // Navigate to home page
        navigateTo('/');
      } else {
        const errorData = await res.json();
        showToast(
          "Login Failed", 
          errorData.message || "Failed to login as development user.",
          'destructive'
        );
      }
    } catch (error: any) {
      showToast(
        "Login Failed", 
        error.message || "Failed to login as development user.",
        'destructive'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (import.meta.env.PROD) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-red-500">Development Only</CardTitle>
            <CardDescription>
              This page is only available in development mode.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle>Development Login</CardTitle>
            <CardDescription>Loading development users...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Development Login</CardTitle>
          <CardDescription>
            Choose a development user to login as. This bypasses normal authentication for testing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {devUsers.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No development users available.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {devUsers.map((user) => (
                <Card key={user.id} className="p-4 hover:bg-accent/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage
                          src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.firstName}${user.lastName}`}
                          alt={`${user.firstName} ${user.lastName}`}
                        />
                        <AvatarFallback>
                          {user.firstName[0]}{user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1">
                        <h3 className="font-semibold text-lg">
                          {user.firstName} {user.lastName}
                        </h3>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        <div className="flex items-center space-x-2">
                          <Badge 
                            variant={getRoleBadgeVariant(user.role)}
                            className="text-xs"
                          >
                            {user.role.replace('_', ' ')}
                          </Badge>
                          {user.salonId && (
                            <Badge variant="outline" className="text-xs">
                              Salon ID: {user.salonId}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleLogin(user.id)}
                      disabled={isLoggingIn}
                      data-testid={`login-${user.role}`}
                    >
                      {isLoggingIn ? 'Logging in...' : 'Login as User'}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}