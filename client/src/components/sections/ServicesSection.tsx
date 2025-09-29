import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, DollarSign, Filter } from "lucide-react";
import type { SectionProps } from "@/components/templates/TemplateRegistry";

interface Service {
  id: string;
  name: string;
  description?: string;
  duration: number;
  price: number;
  category?: string;
}

interface ServicesData {
  title?: string;
  subtitle?: string;
  description?: string;
  services?: Service[];
  showCategories?: boolean;
  showPricing?: boolean;
  showDuration?: boolean;
  showBookingButton?: boolean;
  layout?: "grid" | "list" | "masonry";
  columns?: 2 | 3 | 4;
  categoryFilter?: boolean;
  featuredOnly?: boolean;
  maxItems?: number;
  salon?: any;
}

export function ServicesSection({ data, theme, className = "" }: SectionProps) {
  const servicesData = data as ServicesData;
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  
  // Enhanced professional default values
  const title = servicesData.title || "Signature Services";
  const subtitle = servicesData.subtitle || "LUXURY TREATMENTS & EXPERIENCES";
  const description = servicesData.description || "Indulge in our carefully curated collection of premium beauty treatments, each designed to rejuvenate, enhance, and celebrate your unique beauty with the finest techniques and products.";
  const layout = servicesData.layout || "grid";
  const columns = servicesData.columns || 3;
  const showCategories = servicesData.showCategories !== false;
  const showPricing = servicesData.showPricing !== false;
  const showDuration = servicesData.showDuration !== false;
  const showBookingButton = servicesData.showBookingButton !== false;
  const categoryFilter = servicesData.categoryFilter !== false;
  
  // Get services (from props or featured services)
  const allServices = servicesData.services || servicesData.salon?.featuredServices || [];
  const maxItems = servicesData.maxItems;
  const services = maxItems ? allServices.slice(0, maxItems) : allServices;

  // Get unique categories
  const categories: string[] = ["all", ...Array.from(new Set(services.map((service: Service) => service.category).filter(Boolean) as string[]))];
  
  // Filter services by category
  const filteredServices = selectedCategory === "all" 
    ? services 
    : services.filter((service: Service) => service.category === selectedCategory);

  // Grid classes based on columns
  const gridClasses = {
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  };

  const formatPrice = (price: number) => {
    // Use salon's currency if available, otherwise default to GBP
    const currency = servicesData.salon?.currency || 'GBP';
    const locale = currency === 'GBP' ? 'en-GB' : 'en-US';
    
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
    }).format(price);
  };

  const formatDuration = (duration: number) => {
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${minutes}m`;
    }
  };

  const handleBookService = (service: Service) => {
    // Navigate to booking page with service pre-selected
    const bookingUrl = `/site/${servicesData.salon?.slug}/booking?service=${service.id}`;
    window.location.href = bookingUrl;
  };

  return (
    <section className={`services-section py-20 bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 ${className}`} data-testid="services-section">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-16">
          {subtitle && (
            <div 
              className="text-sm font-medium uppercase tracking-wide mb-4"
              style={{ color: theme?.colors?.primary }}
              data-testid="services-subtitle"
            >
              {subtitle}
            </div>
          )}
          
          <h2 
            className="text-4xl md:text-5xl lg:text-6xl font-bold mb-8 tracking-tight"
            style={{ 
              color: theme?.colors?.text,
              fontFamily: theme?.typography?.headingFont 
            }}
            data-testid="services-title"
          >
            {title}
          </h2>
          
          {description && (
            <p 
              className="text-xl md:text-2xl max-w-4xl mx-auto leading-relaxed opacity-90"
              style={{ color: theme?.colors?.textSecondary }}
              data-testid="services-description"
            >
              {description}
            </p>
          )}
        </div>

        {/* Category Filter */}
        {categoryFilter && categories.length > 1 && (
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {categories.map((category: string) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className="capitalize"
                data-testid={`category-filter-${category}`}
              >
                <Filter className="h-4 w-4 mr-1" />
                {category === "all" ? "All Services" : category}
              </Button>
            ))}
          </div>
        )}

        {/* Services Grid/List */}
        {filteredServices.length > 0 ? (
          <div 
            className={`grid gap-6 ${layout === "grid" ? gridClasses[columns] : "grid-cols-1"}`}
            data-testid="services-grid"
          >
            {filteredServices.map((service: Service) => (
              <Card 
                key={service.id} 
                className="h-full hover:shadow-2xl hover:scale-105 transition-all duration-500 bg-white dark:bg-gray-800 border-0 shadow-xl overflow-hidden group"
                data-testid={`service-card-${service.id}`}
              >
                <CardHeader className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent group-hover:from-blue-50/20 group-hover:to-purple-50/20 transition-all duration-500" />
                  <div className="relative z-10">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-2xl font-bold mb-3 bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-200 bg-clip-text text-transparent" data-testid={`service-name-${service.id}`}>
                        {service.name}
                      </CardTitle>
                      {showCategories && service.category && (
                        <Badge 
                          variant="secondary" 
                          className="mb-3 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-800 border-0 font-medium"
                          data-testid={`service-category-${service.id}`}
                        >
                          {service.category}
                        </Badge>
                      )}
                    </div>
                    
                    {showPricing && (
                      <div 
                        className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent"
                        data-testid={`service-price-${service.id}`}
                      >
                        {formatPrice(service.price)}
                      </div>
                    )}
                  </div>
                  </div>
                </CardHeader>
                
                <CardContent className="p-6">
                  {service.description && (
                    <CardDescription 
                      className="mb-6 text-base leading-relaxed text-gray-600 dark:text-gray-300"
                      data-testid={`service-description-${service.id}`}
                    >
                      {service.description}
                    </CardDescription>
                  )}
                  
                  <div className="flex items-center justify-between">
                    {showDuration && (
                      <div 
                        className="flex items-center text-sm text-gray-500"
                        data-testid={`service-duration-${service.id}`}
                      >
                        <Clock className="h-4 w-4 mr-1" />
                        {formatDuration(service.duration)}
                      </div>
                    )}
                    
                    {showBookingButton && (
                      <Button
                        size="lg"
                        className="w-full font-semibold shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                        onClick={() => handleBookService(service)}
                        data-testid={`service-book-${service.id}`}
                      >
                        Book This Service
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500" data-testid="no-services-message">
              No services available in this category.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}