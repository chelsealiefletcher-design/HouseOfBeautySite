import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { Clock, DollarSign, ArrowRight } from "lucide-react";

interface ServicesSectionProps {
  data?: {
    title?: string;
    subtitle?: string;
    description?: string;
    services?: any[];
    showPricing?: boolean;
    showDuration?: boolean;
    showBookingButton?: boolean;
    layout?: "grid" | "list";
    columns?: number;
    maxItems?: number;
    salon?: any;
  };
  theme?: any;
  className?: string;
}

export function ServicesSection({ data = {}, className = "" }: ServicesSectionProps) {
  const {
    title = "Our Services",
    subtitle,
    description,
    services = [],
    showPricing = true,
    showDuration = true,
    showBookingButton = true,
    layout = "grid",
    columns = 3,
    maxItems = 6,
    salon,
  } = data;

  const displayServices = services.slice(0, maxItems);
  
  const gridCols = {
    2: "md:grid-cols-2",
    3: "md:grid-cols-2 lg:grid-cols-3",
    4: "md:grid-cols-2 lg:grid-cols-4",
  }[columns] || "md:grid-cols-3";

  if (displayServices.length === 0) {
    return null;
  }

  return (
    <section className={`py-20 md:py-28 bg-background ${className}`} data-testid="services-section">
      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          {subtitle && (
            <p className="text-sm md:text-base tracking-[0.3em] uppercase font-medium text-primary" data-testid="services-subtitle">
              {subtitle}
            </p>
          )}
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground" data-testid="services-title">
            {title}
          </h2>
          {description && (
            <p className="text-lg text-muted-foreground leading-relaxed" data-testid="services-description">
              {description}
            </p>
          )}
        </div>

        <div className={`grid grid-cols-1 ${gridCols} gap-8`}>
          {displayServices.map((service) => (
            <Card
              key={service.id}
              className="group border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl overflow-hidden"
              data-testid={`service-card-${service.id}`}
            >
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1 space-y-2">
                    <h3 className="text-xl font-semibold text-foreground group-hover:text-primary transition-colors" data-testid={`service-name-${service.id}`}>
                      {service.name}
                    </h3>
                    {service.category && (
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">
                        {service.category}
                      </p>
                    )}
                  </div>
                  {showPricing && service.price && (
                    <div className="flex items-start gap-1 text-primary font-bold text-xl" data-testid={`service-price-${service.id}`}>
                      <DollarSign className="w-5 h-5 mt-0.5" />
                      <span>{parseFloat(service.price).toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {service.description && (
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2" data-testid={`service-description-${service.id}`}>
                    {service.description}
                  </p>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  {showDuration && service.duration && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid={`service-duration-${service.id}`}>
                      <Clock className="w-4 h-4" />
                      <span>{service.duration} min</span>
                    </div>
                  )}
                  {showBookingButton && (
                    <Link href={`/site/${salon?.slug}/booking?service=${service.id}`}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-primary hover:text-primary hover:bg-primary/10 gap-2"
                        data-testid={`service-book-button-${service.id}`}
                      >
                        Book Now
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {services.length > maxItems && salon?.slug && (
          <div className="text-center mt-12">
            <Link href={`/site/${salon.slug}/services`}>
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-300"
                data-testid="view-all-services-button"
              >
                View All Services
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
