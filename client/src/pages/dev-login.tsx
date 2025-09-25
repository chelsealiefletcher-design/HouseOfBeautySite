import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";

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

export default function DevLogin() {
  // Defensive approach for router context issues
  let setLocation: (path: string) => void;
  
  try {
    const [, setLoc] = useLocation();
    setLocation = setLoc;
  } catch (error) {
    // Fallback if router context isn't available
    console.warn("Router context error in DevLogin, using fallback:", error);
    setLocation = (path: string) => {
      // Fallback navigation using window.location
      window.location.href = path;
    };
  }
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: devUsers, isLoading } = useQuery<DevLoginResponse>({
    queryKey: ['/api/dev/users'],
  });

  const loginMutation = useMutation({
    mutationFn: async (userId: string) => {
      return await apiRequest('/api/dev/login', { 
        method: 'POST', 
        body: JSON.stringify({ userId }) 
      });
    },
    onSuccess: () => {
      toast({
        title: "Development Login Successful",
        description: "You are now logged in as a development user.",
      });
      // Invalidate user query to refetch with new auth status
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      // Redirect to appropriate dashboard
      setLocation('/');
    },
    onError: (error: any) => {
      toast({
        title: "Login Failed",
        description: error.message || "Failed to login as development user.",
        variant: "destructive",
      });
    },
  });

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
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-center">Development Login</CardTitle>
          <CardDescription className="text-center">
            Select a development user to test different roles and permissions.
            This is only available in development mode.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {devUsers?.users?.map((user) => (
            <div
              key={user.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
              data-testid={`dev-user-${user.id}`}
            >
              <div className="flex items-center space-x-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${getRoleColor(user.role)}`}>
                  {user.firstName[0]}{user.lastName[0]}
                </div>
                <div>
                  <div className="font-semibold" data-testid={`text-name-${user.id}`}>
                    {user.firstName} {user.lastName}
                  </div>
                  <div className="text-sm text-muted-foreground" data-testid={`text-email-${user.id}`}>
                    {user.email}
                  </div>
                  <Badge 
                    variant={getRoleBadgeVariant(user.role)} 
                    className="mt-1"
                    data-testid={`badge-role-${user.id}`}
                  >
                    {user.role.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
              </div>
              <Button
                onClick={() => loginMutation.mutate(user.id)}
                disabled={loginMutation.isPending}
                data-testid={`button-login-${user.id}`}
              >
                {loginMutation.isPending ? "Logging in..." : "Login as User"}
              </Button>
            </div>
          ))}
          
          {(!devUsers?.users || devUsers.users.length === 0) && (
            <div className="text-center py-8 text-muted-foreground">
              No development users found. Make sure the database is seeded.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}