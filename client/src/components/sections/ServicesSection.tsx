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
  
  // Default values
  const title = servicesData.title || "Our Services";
  const subtitle = servicesData.subtitle || "";
  const description = servicesData.description || "Discover our range of professional beauty and wellness services";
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
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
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
    <section className={`services-section py-16 ${className}`} data-testid="services-section">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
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
            className="text-3xl md:text-4xl font-bold mb-6"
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
              className="text-lg max-w-3xl mx-auto"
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
                className="h-full hover:shadow-lg transition-shadow duration-300"
                data-testid={`service-card-${service.id}`}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-2" data-testid={`service-name-${service.id}`}>
                        {service.name}
                      </CardTitle>
                      {showCategories && service.category && (
                        <Badge 
                          variant="secondary" 
                          className="mb-2"
                          data-testid={`service-category-${service.id}`}
                        >
                          {service.category}
                        </Badge>
                      )}
                    </div>
                    
                    {showPricing && (
                      <div 
                        className="text-lg font-bold"
                        style={{ color: theme?.colors?.primary }}
                        data-testid={`service-price-${service.id}`}
                      >
                        {formatPrice(service.price)}
                      </div>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent>
                  {service.description && (
                    <CardDescription 
                      className="mb-4"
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
                        size="sm"
                        onClick={() => handleBookService(service)}
                        data-testid={`service-book-${service.id}`}
                      >
                        Book Now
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