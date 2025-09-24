import { useAuth } from "./useAuth";

export interface PermissionContext {
  canViewBookings: boolean;
  canCreateBookings: boolean;
  canEditBookings: boolean;
  canDeleteBookings: boolean;
  canManageCustomers: boolean;
  canManageServices: boolean;
  canManageStaff: boolean;
  canViewReports: boolean;
  canProcessPayments: boolean;
}

export function usePermissions(): PermissionContext {
  const { user } = useAuth();

  if (!user) {
    return {
      canViewBookings: false,
      canCreateBookings: false,
      canEditBookings: false,
      canDeleteBookings: false,
      canManageCustomers: false,
      canManageServices: false,
      canManageStaff: false,
      canViewReports: false,
      canProcessPayments: false,
    };
  }

  switch (user.role) {
    case "super_admin":
      return {
        canViewBookings: true,
        canCreateBookings: true,
        canEditBookings: true,
        canDeleteBookings: true,
        canManageCustomers: true,
        canManageServices: true,
        canManageStaff: true,
        canViewReports: true,
        canProcessPayments: true,
      };

    case "salon_admin":
      return {
        canViewBookings: true,
        canCreateBookings: true,
        canEditBookings: true,
        canDeleteBookings: true,
        canManageCustomers: true,
        canManageServices: true,
        canManageStaff: true,
        canViewReports: true,
        canProcessPayments: true,
      };

    case "staff_member":
      return {
        canViewBookings: true,
        canCreateBookings: true,
        canEditBookings: true,
        canDeleteBookings: false,
        canManageCustomers: true,
        canManageServices: false,
        canManageStaff: false,
        canViewReports: false,
        canProcessPayments: false,
      };

    case "customer":
      return {
        canViewBookings: false, // Only their own bookings
        canCreateBookings: true, // Only for themselves
        canEditBookings: false, // Only their own bookings
        canDeleteBookings: false,
        canManageCustomers: false,
        canManageServices: false,
        canManageStaff: false,
        canViewReports: false,
        canProcessPayments: false,
      };

    default:
      return {
        canViewBookings: false,
        canCreateBookings: false,
        canEditBookings: false,
        canDeleteBookings: false,
        canManageCustomers: false,
        canManageServices: false,
        canManageStaff: false,
        canViewReports: false,
        canProcessPayments: false,
      };
  }
}

export function useBookingPermissions(bookingOwnerId?: string) {
  const { user } = useAuth();
  const permissions = usePermissions();

  const isOwner = user?.id === bookingOwnerId;
  const isStaffMember = user?.role === "staff_member";
  const isAdmin = user?.role === "salon_admin" || user?.role === "super_admin";

  return {
    ...permissions,
    canViewThisBooking: permissions.canViewBookings || isOwner,
    canEditThisBooking: permissions.canEditBookings || (isStaffMember && isOwner),
    canDeleteThisBooking: permissions.canDeleteBookings && isAdmin,
  };
}