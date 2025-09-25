import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Link, useLocation } from "wouter";
import { 
  Menu, 
  Search, 
  Bell, 
  Moon, 
  Sun, 
  Sparkles,
  X,
  ChevronRight
} from "lucide-react";
import { useContextualNavigation, type NavigationConfig } from "./ContextualNavigation";
import { UserMenu } from "./UserMenu";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";

interface ContextualAppShellProps {
  children: React.ReactNode;
  onAddSalon?: () => void;
  onCreateBooking?: () => void;
}

export function ContextualAppShell({ children, onAddSalon, onCreateBooking }: ContextualAppShellProps) {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const navigationConfig = useContextualNavigation({ onAddSalon, onCreateBooking });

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

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const isActiveRoute = (href: string) => {
    if (href === "/" || href === "/admin") {
      return location === href;
    }
    return location.startsWith(href);
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo Section */}
      <div className="flex items-center flex-shrink-0 px-6 py-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-primary to-chart-1 rounded-lg flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground" data-testid="text-platform-name">
              {navigationConfig.brandTitle}
            </h1>
            <p className="text-xs text-muted-foreground">{navigationConfig.brandSubtitle}</p>
          </div>
        </div>
        {isMobile && (
          <SheetClose className="ml-auto">
            <X className="h-5 w-5" />
          </SheetClose>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
        <div className="space-y-1">
          {navigationConfig.navItems.map((item) => (
            <Link 
              key={item.href}
              href={item.href} 
              className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActiveRoute(item.href)
                  ? 'bg-accent text-accent-foreground shadow-sm' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
              }`}
              data-testid={item.testId}
              onClick={() => isMobile && setIsMobileMenuOpen(false)}
            >
              <span className="flex items-center gap-3 flex-1">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge && (
                <Badge variant="secondary" className="ml-auto text-xs">
                  {item.badge}
                </Badge>
              )}
              {isActiveRoute(item.href) && (
                <ChevronRight className="h-4 w-4 ml-auto" />
              )}
            </Link>
          ))}
        </div>

        {/* Quick Actions */}
        {navigationConfig.quickActions.length > 0 && (
          <>
            <Separator className="my-4" />
            <div className="px-3 py-2">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                Quick Actions
              </h3>
              <div className="space-y-2">
                {navigationConfig.quickActions.map((action) => (
                  <Button
                    key={action.testId}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start gap-2 h-9"
                    onClick={() => {
                      action.action();
                      if (isMobile) setIsMobileMenuOpen(false);
                    }}
                    data-testid={action.testId}
                  >
                    {action.icon}
                    {action.label}
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}
      </nav>

      {/* User Menu at Bottom (Mobile Only) */}
      {isMobile && (
        <div className="px-4 py-4 border-t border-border">
          <UserMenu className="w-full justify-start" />
        </div>
      )}
    </div>
  );

  return (
    <div className="h-screen flex bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-50">
        <div className="flex flex-col flex-grow bg-card border-r border-border">
          <SidebarContent />
        </div>
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent isMobile />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex flex-col flex-1 lg:ml-64">
        {/* Top Navigation Bar */}
        <header className="bg-card border-b border-border px-4 lg:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            {/* Mobile Menu Button */}
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost" 
                  size="sm"
                  className="lg:hidden"
                  data-testid="button-mobile-menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>

            {/* Search Bar */}
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="search"
                placeholder="Search..."
                className="pl-10 w-full sm:w-64"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-global-search"
              />
            </div>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-2">
            {/* Dark Mode Toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleDarkMode}
              data-testid="button-theme-toggle"
              className="hidden sm:flex"
            >
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="sm"
              data-testid="button-notifications"
              className="relative"
            >
              <Bell className="h-4 w-4" />
              <Badge 
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
                variant="destructive"
              >
                3
              </Badge>
            </Button>

            {/* User Menu (Desktop Only) */}
            <div className="hidden lg:block">
              <UserMenu />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}