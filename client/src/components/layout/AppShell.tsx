import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Link, useLocation } from "wouter";
import { 
  Menu, 
  Search, 
  Bell, 
  Settings, 
  Moon, 
  Sun, 
  User, 
  LogOut,
  Home,
  Building2,
  Users,
  DollarSign,
  Globe,
  BarChart3,
  Plus,
  Calendar,
  Scissors,
  Clock
} from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
  onAddSalon?: () => void;
  // For salon dashboard content switching
  activeSection?: string;
  onSectionChange?: (section: string) => void;
}

interface NavItem {
  href?: string;
  section?: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  testId: string;
  onClick?: () => void;
}

export function AppShell({ children, onAddSalon, activeSection, onSectionChange }: AppShellProps) {
  const { user } = useAuth();
  const [location] = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Navigation items based on user role
  const getNavItems = (): NavItem[] => {
    if (user?.role === 'super_admin') {
      return [
        {
          href: "/admin",
          label: "Dashboard",
          icon: <Home className="h-5 w-5" />,
          testId: "link-dashboard"
        },
        {
          href: "/admin/salons",
          label: "Salons",
          icon: <Building2 className="h-5 w-5" />,
          badge: 24,
          testId: "link-salons"
        },
        {
          href: "/admin/users",
          label: "Users",
          icon: <Users className="h-5 w-5" />,
          testId: "link-users"
        },
        {
          href: "/admin/financials",
          label: "Financials",
          icon: <DollarSign className="h-5 w-5" />,
          testId: "link-financials"
        },
        {
          href: "/admin/website",
          label: "Websites",
          icon: <Globe className="h-5 w-5" />,
          testId: "link-website"
        },
        {
          href: "/admin/reports",
          label: "Reports",
          icon: <BarChart3 className="h-5 w-5" />,
          testId: "link-reports"
        }
      ];
    } else if (user?.role === 'salon_admin') {
      return [
        {
          section: "overview",
          label: "Dashboard",
          icon: <Home className="h-5 w-5" />,
          testId: "link-salon-dashboard",
          onClick: () => onSectionChange?.("overview")
        },
        {
          section: "bookings",
          label: "Bookings",
          icon: <Calendar className="h-5 w-5" />,
          testId: "link-salon-bookings",
          onClick: () => onSectionChange?.("bookings")
        },
        {
          section: "services",
          label: "Services",
          icon: <Scissors className="h-5 w-5" />,
          testId: "link-salon-services",
          onClick: () => onSectionChange?.("services")
        },
        {
          section: "staff",
          label: "Staff",
          icon: <Users className="h-5 w-5" />,
          testId: "link-salon-staff",
          onClick: () => onSectionChange?.("staff")
        },
        {
          section: "website",
          label: "Website",
          icon: <Globe className="h-5 w-5" />,
          testId: "link-salon-website",
          onClick: () => onSectionChange?.("website")
        },
        {
          section: "calendar",
          label: "Calendar",
          icon: <Clock className="h-5 w-5" />,
          testId: "link-salon-calendar",
          onClick: () => onSectionChange?.("calendar")
        },
        {
          section: "settings",
          label: "Settings",
          icon: <Settings className="h-5 w-5" />,
          testId: "link-salon-settings",
          onClick: () => onSectionChange?.("settings")
        }
      ];
    }
    return [];
  };

  const navItems = getNavItems();

  // Dark mode toggle
  useEffect(() => {
    const isDark = localStorage.getItem('darkMode') === 'true';
    setIsDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem('darkMode', newMode.toString());
    if (newMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Check if current path matches nav item
  const isActiveRoute = (href?: string) => {
    if (!href) return false;
    if (href === "/admin") {
      return location === "/admin";
    }
    return location.startsWith(href);
  };

  // Generate breadcrumbs based on user role
  const getBreadcrumbs = (): { label: string; href: string }[] => {
    const segments = location.split('/').filter(Boolean);
    let breadcrumbs: { label: string; href: string }[] = [];
    
    if (user?.role === 'super_admin') {
      breadcrumbs = [{ label: 'Admin', href: '/admin' }];
    } else if (user?.role === 'salon_admin') {
      breadcrumbs = [{ label: 'Salon', href: '/dashboard' }];
    }
    
    if (segments.length > 1) {
      segments.slice(1).forEach((segment, index) => {
        const href = '/' + segments.slice(0, index + 2).join('/');
        const label = segment.charAt(0).toUpperCase() + segment.slice(1);
        breadcrumbs.push({ label, href });
      });
    }
    
    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  // Sidebar content component
  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo Section */}
      <div className="flex items-center flex-shrink-0 px-4 sm:px-6 py-4 sm:py-6 border-b border-border bg-gradient-to-r from-primary/5 to-accent/5">
        <div className="flex items-center space-x-3 w-full">
          <div className="w-10 h-10 bg-gradient-to-br from-primary via-primary/90 to-accent rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
            <span className="text-primary-foreground font-bold text-xl">B</span>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent truncate" data-testid="text-platform-name">
              BeautyHub
            </h1>
            <p className="text-xs text-muted-foreground font-medium truncate">
              {user?.role === 'super_admin' ? 'Platform Admin' : 'Salon Admin'}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-3 sm:px-4 py-4 space-y-1 overflow-y-auto">
        <div className="space-y-1 sm:space-y-2">
          {navItems.map((item) => {
            const isActive = item.href ? isActiveRoute(item.href) : (activeSection === item.section);
            const commonClassName = `group flex items-center px-3 sm:px-4 py-3 sm:py-3 text-sm font-medium rounded-xl transition-all duration-200 min-h-[44px] ${
              isActive
                ? 'bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg shadow-primary/25' 
                : 'text-muted-foreground hover:text-foreground hover:bg-gradient-to-r hover:from-accent/50 hover:to-accent/30'
            }`;
            
            const content = (
              <>
                <div className={`p-1.5 rounded-lg flex-shrink-0 ${
                  isActive
                    ? 'bg-primary-foreground/20'
                    : 'group-hover:bg-accent/50'
                }`}>
                  {item.icon}
                </div>
                <span className="ml-3 truncate">{item.label}</span>
                {item.badge && (
                  <span className="ml-auto bg-destructive text-destructive-foreground rounded-full px-2 py-1 text-xs font-bold shadow-sm flex-shrink-0">
                    {item.badge}
                  </span>
                )}
              </>
            );

            if (item.href) {
              // Link-based navigation for super admin
              return (
                <Link 
                  key={item.href || item.testId}
                  href={item.href}
                  className={commonClassName}
                  data-testid={item.testId}
                  onClick={() => mobile && setIsMobileMenuOpen(false)}
                >
                  {content}
                </Link>
              );
            } else {
              // Button-based navigation for salon admin
              return (
                <button
                  key={item.section || item.testId}
                  className={commonClassName}
                  data-testid={item.testId}
                  onClick={() => {
                    item.onClick?.();
                    mobile && setIsMobileMenuOpen(false);
                  }}
                >
                  {content}
                </button>
              );
            }
          })}
        </div>

        {/* Quick Actions */}
        <div className="pt-4 sm:pt-6 border-t border-border/50 mt-4">
          <div className="px-3 pb-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Quick Actions
            </h3>
          </div>
          <div className="space-y-1">
            {onAddSalon && (
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-accent h-auto py-3 px-3 min-h-[44px]"
                onClick={() => {
                  onAddSalon();
                  mobile && setIsMobileMenuOpen(false);
                }}
                data-testid="button-add-salon-quick"
              >
                <Plus className="h-4 w-4 mr-3 flex-shrink-0" />
                <span className="truncate">Add New Salon</span>
              </Button>
            )}
            
            <Link 
              href="/admin/settings"
              className="text-muted-foreground hover:text-foreground hover:bg-accent group flex items-center px-3 py-3 text-sm font-medium rounded-md transition-colors min-h-[44px]"
              data-testid="link-settings"
              onClick={() => mobile && setIsMobileMenuOpen(false)}
            >
              <Settings className="h-4 w-4 mr-3 flex-shrink-0" />
              <span className="truncate">Settings</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* User Profile */}
      <div className="flex-shrink-0 flex border-t border-border p-3 sm:p-4 bg-accent/20">
        <div className="flex items-center w-full">
          <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-primary-foreground text-sm font-medium">
              {user?.firstName?.charAt(0) || 'SA'}
            </span>
          </div>
          <div className="ml-3 flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate" data-testid="text-user-role">
              {user?.role === 'super_admin' ? 'Super Admin' : 'Salon Admin'}
            </p>
            <p className="text-xs text-muted-foreground truncate" data-testid="text-user-email">
              {user?.email || 'admin@beautyhub.com'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 md:z-50">
        <div className="flex flex-col flex-grow bg-card border-r border-border">
          <SidebarContent />
        </div>
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <SidebarContent mobile />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="md:ml-64 min-h-screen flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-40 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 border-b border-border">
          <div className="px-3 sm:px-4 lg:px-6">
            <div className="flex items-center justify-between h-14 sm:h-16">
              {/* Left side */}
              <div className="flex items-center space-x-2 sm:space-x-4 flex-1 min-w-0">
                {/* Mobile menu button */}
                <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                  <SheetTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="md:hidden h-10 w-10 p-0 flex-shrink-0"
                      aria-label="Open navigation menu"
                      data-testid="button-mobile-menu"
                    >
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                </Sheet>

                {/* Breadcrumbs */}
                <nav aria-label="Breadcrumb" className="hidden sm:flex items-center space-x-2 text-sm min-w-0 flex-1">
                  {breadcrumbs.map((crumb, index) => (
                    <div key={crumb.href} className="flex items-center min-w-0">
                      {index > 0 && <span className="mx-2 text-muted-foreground flex-shrink-0">/</span>}
                      {index === breadcrumbs.length - 1 ? (
                        <span className="font-medium text-foreground truncate">{crumb.label}</span>
                      ) : (
                        <Link 
                          href={crumb.href}
                          className="text-muted-foreground hover:text-foreground transition-colors truncate"
                        >
                          {crumb.label}
                        </Link>
                      )}
                    </div>
                  ))}
                </nav>
                
                {/* Mobile breadcrumb */}
                <div className="sm:hidden flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {breadcrumbs[breadcrumbs.length - 1]?.label || 'Dashboard'}
                  </p>
                </div>
              </div>

              {/* Right side */}
              <div className="flex items-center space-x-1 sm:space-x-3 flex-shrink-0">
                {/* Search */}
                <div className="relative hidden lg:block">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    type="text" 
                    placeholder="Search..."
                    className="w-48 xl:w-64 pl-9 bg-background h-9"
                    data-testid="input-global-search"
                  />
                </div>

                {/* Mobile search button */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="lg:hidden h-9 w-9 p-0"
                  aria-label="Search"
                  data-testid="button-mobile-search"
                >
                  <Search className="h-4 w-4" />
                </Button>

                {/* Theme toggle */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleDarkMode}
                  aria-label="Toggle dark mode"
                  className="h-9 w-9 p-0"
                  data-testid="button-theme-toggle"
                >
                  {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>

                {/* Notifications */}
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="relative h-9 w-9 p-0"
                  aria-label="Open notifications"
                  data-testid="button-notifications"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-destructive"></span>
                </Button>

                {/* User menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="h-9 w-9 p-0"
                      data-testid="button-user-menu"
                    >
                      <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center">
                        <span className="text-primary-foreground text-xs font-medium">
                          {user?.firstName?.charAt(0) || 'SA'}
                        </span>
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-2 py-1.5">
                      <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>
                      <User className="mr-2 h-4 w-4" />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Settings className="mr-2 h-4 w-4" />
                      Settings
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive">
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}