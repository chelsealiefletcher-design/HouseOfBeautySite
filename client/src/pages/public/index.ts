// Export all public salon pages
export { PublicSalonHome } from "./PublicSalonHome";
export { PublicSalonServices } from "./PublicSalonServices";
export { PublicSalonAbout } from "./PublicSalonAbout";
export { PublicSalonBooking } from "./PublicSalonBooking";
export { PublicSalonLogin } from "./PublicSalonLogin";
export { PublicSalonRegister } from "./PublicSalonRegister";
export { PublicSalonAccount } from "./PublicSalonAccount";
export { PublicSalonResetPassword } from "./PublicSalonResetPassword";

// Page metadata for routing and navigation
export const publicPageRoutes = [
  {
    path: "/site/:slug",
    component: "PublicSalonHome",
    name: "Home",
    description: "Salon homepage with hero, featured services, and testimonials",
  },
  {
    path: "/site/:slug/services",
    component: "PublicSalonServices", 
    name: "Services",
    description: "Complete list of salon services with booking options",
  },
  {
    path: "/site/:slug/about",
    component: "PublicSalonAbout",
    name: "About",
    description: "About the salon and team information",
  },
  {
    path: "/site/:slug/booking",
    component: "PublicSalonBooking",
    name: "Booking",
    description: "Online appointment booking system",
  },
  {
    path: "/site/:slug/login",
    component: "PublicSalonLogin",
    name: "Login",
    description: "Customer login page",
  },
  {
    path: "/site/:slug/register",
    component: "PublicSalonRegister",
    name: "Register",
    description: "Customer registration page",
  },
  {
    path: "/site/:slug/account",
    component: "PublicSalonAccount",
    name: "Account",
    description: "Customer account management and booking history",
  },
  {
    path: "/site/:slug/reset-password",
    component: "PublicSalonResetPassword",
    name: "Reset Password",
    description: "Request password reset",
  },
];

// Utility function to generate navigation links
export function generatePublicNavigation(slug: string, isLoggedIn = false) {
  const baseNavigation = [
    { label: "Home", href: `/site/${slug}`, active: false },
    { label: "Services", href: `/site/${slug}/services`, active: false },
    { label: "About", href: `/site/${slug}/about`, active: false },
    { label: "Book Now", href: `/site/${slug}/booking`, active: false, primary: true },
  ];

  const authNavigation = isLoggedIn
    ? [
        { label: "My Account", href: `/site/${slug}/account`, active: false },
        { label: "Logout", href: "#", active: false, action: "logout" },
      ]
    : [
        { label: "Login", href: `/site/${slug}/login`, active: false },
        { label: "Sign Up", href: `/site/${slug}/register`, active: false },
      ];

  return [...baseNavigation, ...authNavigation];
}

// Utility function to get page component by route
export function getPublicPageComponent(route: string) {
  switch (route) {
    case "home":
      return "PublicSalonHome";
    case "services":
      return "PublicSalonServices";
    case "about":
      return "PublicSalonAbout";
    case "booking":
      return "PublicSalonBooking";
    case "login":
      return "PublicSalonLogin";
    case "register":
      return "PublicSalonRegister";
    case "account":
      return "PublicSalonAccount";
    case "reset-password":
      return "PublicSalonResetPassword";
    default:
      return "PublicSalonHome";
  }
}