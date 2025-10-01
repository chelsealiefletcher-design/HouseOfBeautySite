import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Phone, Mail, Clock } from "lucide-react";

interface LocationSectionProps {
  data?: {
    title?: string;
    subtitle?: string;
    description?: string;
    showMap?: boolean;
    showHours?: boolean;
    salon?: any;
  };
  theme?: any;
  className?: string;
}

export function LocationSection({ data = {}, className = "" }: LocationSectionProps) {
  const {
    title = "Visit Us",
    subtitle,
    description,
    showMap = true,
    showHours = true,
    salon,
  } = data;

  if (!salon) {
    return null;
  }

  const businessHours = [
    { day: "Monday - Friday", hours: "9:00 AM - 7:00 PM" },
    { day: "Saturday", hours: "10:00 AM - 6:00 PM" },
    { day: "Sunday", hours: "Closed" },
  ];

  return (
    <section className={`py-20 md:py-28 bg-muted/30 ${className}`} data-testid="location-section">
      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          {subtitle && (
            <p className="text-sm md:text-base tracking-[0.3em] uppercase font-medium text-primary" data-testid="location-subtitle">
              {subtitle}
            </p>
          )}
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground" data-testid="location-title">
            {title}
          </h2>
          {description && (
            <p className="text-lg text-muted-foreground leading-relaxed" data-testid="location-description">
              {description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
          <Card className="border-border">
            <CardContent className="p-8 space-y-6">
              <h3 className="text-2xl font-semibold text-foreground mb-6">Contact Information</h3>
              
              {salon.address && (
                <div className="flex items-start gap-4" data-testid="location-address">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <MapPin className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground mb-1">Address</p>
                    <p className="text-muted-foreground">{salon.address}</p>
                  </div>
                </div>
              )}

              {salon.phone && (
                <div className="flex items-start gap-4" data-testid="location-phone">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <Phone className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground mb-1">Phone</p>
                    <a href={`tel:${salon.phone}`} className="text-muted-foreground hover:text-primary transition-colors">
                      {salon.phone}
                    </a>
                  </div>
                </div>
              )}

              {salon.email && (
                <div className="flex items-start gap-4" data-testid="location-email">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground mb-1">Email</p>
                    <a href={`mailto:${salon.email}`} className="text-muted-foreground hover:text-primary transition-colors">
                      {salon.email}
                    </a>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {showHours && (
            <Card className="border-border">
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-2xl font-semibold text-foreground">Opening Hours</h3>
                </div>
                
                <div className="space-y-4" data-testid="location-hours">
                  {businessHours.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center pb-3 border-b border-border last:border-0">
                      <span className="font-medium text-foreground">{item.day}</span>
                      <span className="text-muted-foreground">{item.hours}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
