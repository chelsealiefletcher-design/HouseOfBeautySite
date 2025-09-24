// Export all public salon pages
export { PublicSalonHome } from "./PublicSalonHome";
export { PublicSalonServices } from "./PublicSalonServices";
export { PublicSalonAbout } from "./PublicSalonAbout";
export { PublicSalonBooking } from "./PublicSalonBooking";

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
];

// Utility function to generate navigation links
export function generatePublicNavigation(slug: string) {
  return [
    { label: "Home", href: `/site/${slug}`, active: false },
    { label: "Services", href: `/site/${slug}/services`, active: false },
    { label: "About", href: `/site/${slug}/about`, active: false },
    { label: "Book Now", href: `/site/${slug}/booking`, active: false, primary: true },
  ];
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
    default:
      return "PublicSalonHome";
  }
}