import { useAuth } from "@/hooks/useAuth";
import { 
  Home,
  Building2,
  Users,
  DollarSign,
  Globe,
  BarChart3,
  Calendar,
  UserCheck,
  Settings,
  PenTool,
  Plus,
  Sparkles
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  testId: string;
  description?: string;
}

export interface QuickAction {
  label: string;
  icon: React.ReactNode;
  action: () => void;
  testId: string;
  description?: string;
}

export interface NavigationConfig {
  navItems: NavItem[];
  quickActions: QuickAction[];
  brandTitle: string;
  brandSubtitle: string;
}

interface ContextualNavigationProps {
  onAddSalon?: () => void;
  onCreateBooking?: () => void;
}

export function useContextualNavigation({ onAddSalon, onCreateBooking }: ContextualNavigationProps = {}): NavigationConfig {
  const { user } = useAuth();

  // Super Admin Navigation
  if (user?.role === 'super_admin') {
    return {
      brandTitle: "BeautyHub",
      brandSubtitle: "Platform Admin",
      navItems: [
        {
          href: "/admin",
          label: "Dashboard",
          icon: <Home className="h-5 w-5" />,
          testId: "link-admin-dashboard",
          description: "Platform overview and statistics"
        },
        {
          href: "/admin/salons",
          label: "Salons", 
          icon: <Building2 className="h-5 w-5" />,
          testId: "link-admin-salons",
          description: "Manage salon accounts and settings"
        },
        {
          href: "/admin/users",
          label: "Users",
          icon: <Users className="h-5 w-5" />,
          testId: "link-admin-users",
          description: "User management and permissions"
        },
        {
          href: "/admin/financials",
          label: "Financials",
          icon: <DollarSign className="h-5 w-5" />,
          testId: "link-admin-financials",
          description: "Revenue tracking and financial reports"
        },
        {
          href: "/admin/website",
          label: "Websites",
          icon: <Globe className="h-5 w-5" />,
          testId: "link-admin-websites",
          description: "Global website management"
        },
        {
          href: "/admin/reports",
          label: "Reports",
          icon: <BarChart3 className="h-5 w-5" />,
          testId: "link-admin-reports",
          description: "Analytics and performance reports"
        }
      ],
      quickActions: [
        {
          label: "Add New Salon",
          icon: <Plus className="h-4 w-4" />,
          action: () => onAddSalon?.(),
          testId: "button-add-salon",
          description: "Onboard a new salon to the platform"
        }
      ]
    };
  }

  // Salon Admin Navigation
  if (user?.role === 'salon_admin') {
    return {
      brandTitle: "BeautyHub",
      brandSubtitle: "Salon Admin",
      navItems: [
        {
          href: "/dashboard",
          label: "Dashboard",
          icon: <Home className="h-5 w-5" />,
          testId: "link-salon-dashboard",
          description: "Salon overview and daily operations"
        },
        {
          href: "/bookings",
          label: "Bookings",
          icon: <Calendar className="h-5 w-5" />,
          testId: "link-salon-bookings",
          description: "Manage appointments and schedule"
        },
        {
          href: "/customers",
          label: "Customers",
          icon: <UserCheck className="h-5 w-5" />,
          testId: "link-salon-customers",
          description: "Customer profiles and history"
        },
        {
          href: "/staff",
          label: "Staff",
          icon: <Users className="h-5 w-5" />,
          testId: "link-salon-staff",
          description: "Team management and schedules"
        },
        {
          href: "/website",
          label: "Website",
          icon: <Globe className="h-5 w-5" />,
          testId: "link-salon-website",
          description: "Manage your salon website"
        },
        {
          href: "/analytics",
          label: "Analytics",
          icon: <BarChart3 className="h-5 w-5" />,
          testId: "link-salon-analytics",
          description: "Performance insights and reports"
        },
        {
          href: "/settings",
          label: "Settings",
          icon: <Settings className="h-5 w-5" />,
          testId: "link-salon-settings",
          description: "Salon configuration and preferences"
        }
      ],
      quickActions: [
        {
          label: "New Booking",
          icon: <Plus className="h-4 w-4" />,
          action: () => onCreateBooking?.(),
          testId: "button-new-booking",
          description: "Create a new appointment"
        },
        {
          label: "Website Settings",
          icon: <PenTool className="h-4 w-4" />,
          action: () => window.location.href = '/website/settings',
          testId: "button-website-settings",
          description: "Customize your website"
        }
      ]
    };
  }

  // Staff Member Navigation
  if (user?.role === 'staff_member') {
    return {
      brandTitle: "BeautyHub",
      brandSubtitle: "Staff Portal",
      navItems: [
        {
          href: "/dashboard",
          label: "Dashboard",
          icon: <Home className="h-5 w-5" />,
          testId: "link-staff-dashboard",
          description: "Your daily schedule and tasks"
        },
        {
          href: "/bookings",
          label: "My Bookings",
          icon: <Calendar className="h-5 w-5" />,
          testId: "link-staff-bookings",
          description: "Your appointments and schedule"
        },
        {
          href: "/customers",
          label: "Customers",
          icon: <UserCheck className="h-5 w-5" />,
          testId: "link-staff-customers",
          description: "View customer information"
        },
        {
          href: "/website/content",
          label: "Website Content",
          icon: <PenTool className="h-5 w-5" />,
          testId: "link-staff-content",
          description: "Update website content"
        }
      ],
      quickActions: [
        {
          label: "New Booking",
          icon: <Plus className="h-4 w-4" />,
          action: () => onCreateBooking?.(),
          testId: "button-staff-new-booking",
          description: "Book an appointment"
        }
      ]
    };
  }

  // Customer Navigation
  if (user?.role === 'customer') {
    return {
      brandTitle: "BeautyHub",
      brandSubtitle: "Customer Portal",
      navItems: [
        {
          href: "/my-bookings",
          label: "My Bookings",
          icon: <Calendar className="h-5 w-5" />,
          testId: "link-customer-bookings",
          description: "View and manage your appointments"
        },
        {
          href: "/profile",
          label: "Profile",
          icon: <UserCheck className="h-5 w-5" />,
          testId: "link-customer-profile",
          description: "Update your personal information"
        },
        {
          href: "/favorites",
          label: "Favorites",
          icon: <Sparkles className="h-5 w-5" />,
          testId: "link-customer-favorites",
          description: "Your favorite salons and services"
        }
      ],
      quickActions: [
        {
          label: "Book Appointment",
          icon: <Plus className="h-4 w-4" />,
          action: () => window.location.href = '/booking',
          testId: "button-customer-book",
          description: "Find and book a service"
        }
      ]
    };
  }

  // Default/Fallback Navigation (should not happen in normal flow)
  return {
    brandTitle: "BeautyHub",
    brandSubtitle: "Portal",
    navItems: [],
    quickActions: []
  };
}