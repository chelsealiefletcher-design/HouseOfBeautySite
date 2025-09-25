import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger,
  DropdownMenuLabel
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Settings, 
  LogOut, 
  HelpCircle, 
  Crown,
  Building2,
  Scissors,
  UserCheck,
  CreditCard,
  Bell,
  ChevronDown
} from "lucide-react";

interface UserMenuProps {
  className?: string;
}

export function UserMenu({ className }: UserMenuProps) {
  const { user } = useAuth();

  if (!user) return null;

  const getUserInitials = (firstName?: string, lastName?: string, email?: string) => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    if (firstName) {
      return firstName.slice(0, 2).toUpperCase();
    }
    if (email) {
      return email.slice(0, 2).toUpperCase();
    }
    return "U";
  };

  const getRoleIcon = () => {
    switch (user.role) {
      case 'super_admin':
        return <Crown className="h-4 w-4" />;
      case 'salon_admin':
        return <Building2 className="h-4 w-4" />;
      case 'staff_member':
        return <Scissors className="h-4 w-4" />;
      case 'customer':
        return <UserCheck className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getRoleLabel = () => {
    switch (user.role) {
      case 'super_admin':
        return 'Platform Admin';
      case 'salon_admin':
        return 'Salon Admin';
      case 'staff_member':
        return 'Staff Member';
      case 'customer':
        return 'Customer';
      default:
        return 'User';
    }
  };

  const getRoleBadgeVariant = () => {
    switch (user.role) {
      case 'super_admin':
        return 'default';
      case 'salon_admin':
        return 'secondary';
      case 'staff_member':
        return 'outline';
      case 'customer':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const handleLogout = () => {
    window.location.href = '/api/logout';
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className={`h-auto p-2 flex items-center gap-3 hover:bg-accent ${className}`}
          data-testid="button-user-menu"
        >
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.profileImageUrl || undefined} alt={user.firstName || user.email || 'User'} />
            <AvatarFallback className="text-xs font-medium">
              {getUserInitials(user.firstName || undefined, user.lastName || undefined, user.email || undefined)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex items-center gap-2 text-left">
            <div className="flex flex-col">
              <span className="text-sm font-medium leading-none">
                {user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user.email}
              </span>
              <div className="flex items-center gap-1 mt-1">
                {getRoleIcon()}
                <span className="text-xs text-muted-foreground">
                  {getRoleLabel()}
                </span>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent className="w-64" align="end" data-testid="dropdown-user-menu">
        {/* User Info Header */}
        <DropdownMenuLabel className="flex flex-col gap-2 p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={user.profileImageUrl || undefined} alt={user.firstName || user.email || 'User'} />
              <AvatarFallback className="text-sm font-medium">
                {getUserInitials(user.firstName || undefined, user.lastName || undefined, user.email || undefined)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="font-medium text-sm">
                {user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user.email}
              </span>
              <span className="text-xs text-muted-foreground">{user.email}</span>
            </div>
          </div>
          <Badge variant={getRoleBadgeVariant()} className="w-fit text-xs">
            {getRoleIcon()}
            <span className="ml-1">{getRoleLabel()}</span>
          </Badge>
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />
        
        {/* Role-specific Menu Items */}
        {user.role === 'super_admin' && (
          <>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/admin/profile'}
              data-testid="menu-admin-profile"
            >
              <User className="h-4 w-4 mr-2" />
              Admin Profile
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/admin/settings'}
              data-testid="menu-platform-settings"
            >
              <Settings className="h-4 w-4 mr-2" />
              Platform Settings
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/admin/notifications'}
              data-testid="menu-admin-notifications"
            >
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        
        {(user.role === 'salon_admin' || user.role === 'staff_member') && (
          <>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/profile'}
              data-testid="menu-salon-profile"
            >
              <User className="h-4 w-4 mr-2" />
              My Profile
            </DropdownMenuItem>
            {user.role === 'salon_admin' && (
              <>
                <DropdownMenuItem 
                  onClick={() => window.location.href = '/settings'}
                  data-testid="menu-salon-settings"
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Salon Settings
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => window.location.href = '/billing'}
                  data-testid="menu-salon-billing"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Billing & Plans
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuItem 
              onClick={() => window.location.href = '/notifications'}
              data-testid="menu-salon-notifications"
            >
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        
        {user.role === 'customer' && (
          <>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/profile'}
              data-testid="menu-customer-profile"
            >
              <User className="h-4 w-4 mr-2" />
              My Profile
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/payment-methods'}
              data-testid="menu-customer-payment"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Payment Methods
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => window.location.href = '/notifications'}
              data-testid="menu-customer-notifications"
            >
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        
        {/* Common Menu Items */}
        <DropdownMenuItem 
          onClick={() => window.location.href = '/help'}
          data-testid="menu-help"
        >
          <HelpCircle className="h-4 w-4 mr-2" />
          Help & Support
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem 
          onClick={handleLogout}
          className="text-destructive focus:text-destructive"
          data-testid="menu-logout"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}