import { useSalonAuth } from "@/hooks/useSalonAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Link } from "wouter";
import { 
  User, 
  LogOut, 
  ShoppingCart, 
  Calendar,
  UserCircle,
  Menu,
  X
} from "lucide-react";
import { generatePublicNavigation } from "@/pages/public";
import { useState } from "react";
import { useCart } from "@/components/booking/CartContext";
import { AuthModal } from "./AuthModal";
import { useQueryClient } from "@tanstack/react-query";

interface PublicSalonHeaderProps {
  salonSlug: string;
  salonName?: string;
  salonLogo?: string;
  primaryColor?: string;
}

export function PublicSalonHeader({ 
  salonSlug, 
  salonName, 
  salonLogo, 
  primaryColor = "#3b82f6" 
}: PublicSalonHeaderProps) {
  // Normalize slug by removing any leading "/site/" prefix
  const normalizeSlug = (s: string) => s.replace(/^\/?site\//, "").replace(/^\//, "");
  const slug = normalizeSlug(salonSlug);
  
  const { customer, isAuthenticated, refetch } = useSalonAuth(slug);
  const { cartItems } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const queryClient = useQueryClient();

  const navigation = generatePublicNavigation(slug, isAuthenticated);
  
  const cartItemCount = cartItems.length;

  const getUserInitials = () => {
    if (!customer) return "U";
    if (customer.firstName && customer.lastName) {
      return `${customer.firstName[0]}${customer.lastName[0]}`.toUpperCase();
    }
    if (customer.firstName) {
      return customer.firstName.slice(0, 2).toUpperCase();
    }
    if (customer.email) {
      return customer.email.slice(0, 2).toUpperCase();
    }
    return "U";
  };

  const handleLogout = () => {
    window.location.href = `/api/salons/${slug}/auth/logout`;
  };

  const handleAuthSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/salons", slug, "auth", "me"] });
    refetch?.();
  };

  const openAuthModal = (tab: "login" | "register") => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  return (
    <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo/Brand */}
          <div className="flex items-center">
            <Link href={`/site/${slug}`} className="flex items-center space-x-3" data-testid="salon-logo-link">
              {salonLogo ? (
                <img 
                  src={salonLogo} 
                  alt={`${salonName} logo`} 
                  className="h-8 w-auto"
                />
              ) : (
                <div 
                  className="h-8 w-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                  style={{ backgroundColor: primaryColor }}
                >
                  {salonName ? salonName.charAt(0).toUpperCase() : 'S'}
                </div>
              )}
              {salonName && (
                <span className="text-xl font-bold text-gray-900 dark:text-white hidden sm:block">
                  {salonName}
                </span>
              )}
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navigation.map((item) => {
              if ('action' in item && item.action === "logout") {
                return null; // Handle logout in user menu
              }
              
              return (
                <Link 
                  key={item.href} 
                  href={item.href}
                  className={`text-sm font-medium transition-colors hover:text-primary ${
                    'primary' in item && item.primary 
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md' 
                      : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                  data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right side actions */}
          <div className="flex items-center space-x-4">
            {/* Cart Icon */}
            <Link 
              href={`/site/${slug}/booking`} 
              className="relative"
              data-testid="cart-link"
            >
              <Button variant="ghost" size="sm" className="relative">
                <ShoppingCart className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                  >
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
            </Link>

            {/* User Menu or Auth Buttons */}
            {isAuthenticated && customer ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full" data-testid="user-menu">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {getUserInitials()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      {customer.firstName && customer.lastName && (
                        <p className="font-medium">{customer.firstName} {customer.lastName}</p>
                      )}
                      <p className="w-[200px] truncate text-sm text-muted-foreground">
                        {customer.email}
                      </p>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={`/site/${slug}/account`} className="w-full" data-testid="account-link">
                      <User className="mr-2 h-4 w-4" />
                      My Account
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/site/${slug}/booking`} className="w-full" data-testid="my-bookings-link">
                      <Calendar className="mr-2 h-4 w-4" />
                      My Bookings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} data-testid="logout-button">
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => openAuthModal("login")}
                    data-testid="login-button"
                  >
                    <UserCircle className="h-4 w-4 mr-2" />
                    Login
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={() => openAuthModal("register")}
                    data-testid="register-button"
                  >
                    Sign Up
                  </Button>
                </div>
                <Link 
                  href={`/site/${slug}/staff-login`}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors border-l pl-4 border-gray-200 dark:border-gray-700"
                  data-testid="staff-login-link"
                >
                  Staff Login
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              data-testid="mobile-menu-button"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200 dark:border-gray-700">
            <div className="space-y-2">
              {navigation.map((item) => {
                if ('action' in item && item.action === "logout") {
                  return (
                    <button
                      key="logout"
                      onClick={handleLogout}
                      className="block w-full text-left px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md"
                      data-testid="mobile-logout-button"
                    >
                      Logout
                    </button>
                  );
                }
                
                return (
                  <Link 
                    key={item.href} 
                    href={item.href}
                    className={`block px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                      'primary' in item && item.primary 
                        ? 'bg-primary text-primary-foreground' 
                        : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    data-testid={`mobile-nav-${item.label.toLowerCase().replace(' ', '-')}`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              
              {/* Mobile auth buttons for non-authenticated users */}
              {!isAuthenticated && (
                <div className="pt-2 border-t border-gray-200 dark:border-gray-700 space-y-2">
                  <button 
                    className="block w-full text-left px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md"
                    onClick={() => {
                      openAuthModal("login");
                      setIsMobileMenuOpen(false);
                    }}
                    data-testid="mobile-login-button"
                  >
                    Login
                  </button>
                  <button 
                    className="block w-full text-left px-3 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md"
                    onClick={() => {
                      openAuthModal("register");
                      setIsMobileMenuOpen(false);
                    }}
                    data-testid="mobile-register-button"
                  >
                    Sign Up
                  </button>
                  <Link
                    href={`/site/${slug}/staff-login`}
                    className="block w-full text-left px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md border-t border-gray-200 dark:border-gray-700 pt-3 mt-2"
                    onClick={() => setIsMobileMenuOpen(false)}
                    data-testid="mobile-staff-login-link"
                  >
                    Staff Login
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        salonSlug={slug}
        salonName={salonName || "Salon"}
        defaultTab={authModalTab}
      />
    </header>
  );
}