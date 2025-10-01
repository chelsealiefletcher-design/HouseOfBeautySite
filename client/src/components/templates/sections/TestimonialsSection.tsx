import { Card, CardContent } from "@/components/ui/card";
import { Star } from "lucide-react";

interface TestimonialsSectionProps {
  data?: {
    title?: string;
    subtitle?: string;
    description?: string;
    testimonials?: any[];
    layout?: "grid" | "carousel";
    salon?: any;
  };
  theme?: any;
  className?: string;
}

export function TestimonialsSection({ data = {}, className = "" }: TestimonialsSectionProps) {
  const {
    title = "What Our Clients Say",
    subtitle,
    description,
    testimonials = [],
    layout = "grid",
  } = data;

  // Default testimonials if none provided
  const displayTestimonials = testimonials.length > 0 ? testimonials : [
    {
      id: 1,
      customerName: "Sarah M.",
      rating: 5,
      comment: "Absolutely amazing experience! The attention to detail and professional service exceeded all my expectations. I always leave feeling pampered and beautiful.",
    },
    {
      id: 2,
      customerName: "Emma L.",
      rating: 5,
      comment: "The best salon I've ever been to! The staff are incredibly skilled and friendly. They really take the time to understand what you want.",
    },
    {
      id: 3,
      customerName: "Jessica R.",
      rating: 5,
      comment: "I've been a loyal client for over a year now and wouldn't go anywhere else. The quality of service is consistently excellent!",
    },
  ];

  return (
    <section className={`py-20 md:py-28 bg-background ${className}`} data-testid="testimonials-section">
      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          {subtitle && (
            <p className="text-sm md:text-base tracking-[0.3em] uppercase font-medium text-primary" data-testid="testimonials-subtitle">
              {subtitle}
            </p>
          )}
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground" data-testid="testimonials-title">
            {title}
          </h2>
          {description && (
            <p className="text-lg text-muted-foreground leading-relaxed" data-testid="testimonials-description">
              {description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {displayTestimonials.slice(0, 3).map((testimonial) => (
            <Card
              key={testimonial.id}
              className="border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl"
              data-testid={`testimonial-card-${testimonial.id}`}
            >
              <CardContent className="p-6 space-y-4">
                <div className="flex gap-1">
                  {Array.from({ length: testimonial.rating || 5 }).map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-primary text-primary" />
                  ))}
                </div>

                <p className="text-muted-foreground leading-relaxed italic" data-testid={`testimonial-comment-${testimonial.id}`}>
                  "{testimonial.comment || testimonial.review}"
                </p>

                <div className="pt-4 border-t border-border">
                  <p className="font-semibold text-foreground" data-testid={`testimonial-author-${testimonial.id}`}>
                    {testimonial.customerName || testimonial.name}
                  </p>
                  {testimonial.service && (
                    <p className="text-sm text-muted-foreground">{testimonial.service}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
