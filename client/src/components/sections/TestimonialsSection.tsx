import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Star, Quote } from "lucide-react";
import type { SectionProps } from "@/components/templates/TemplateRegistry";

interface Testimonial {
  id: string;
  name: string;
  email?: string;
  rating: number;
  review: string;
  date?: string;
  service?: string;
  avatarUrl?: string;
  location?: string;
}

interface TestimonialsData {
  title?: string;
  subtitle?: string;
  description?: string;
  testimonials?: Testimonial[];
  autoplay?: boolean;
  autoplayDelay?: number;
  showRating?: boolean;
  showService?: boolean;
  showDate?: boolean;
  layout?: "carousel" | "grid" | "masonry";
  columns?: 2 | 3;
  maxItems?: number;
  salon?: any;
}

export function TestimonialsSection({ data, theme, className = "" }: SectionProps) {
  const testimonialsData = data as TestimonialsData;
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Enhanced professional default values
  const title = testimonialsData.title || "Client Love Stories";
  const subtitle = testimonialsData.subtitle || "TESTIMONIALS & REVIEWS";
  const description = testimonialsData.description || "Discover what our valued clients are saying about their transformative beauty experiences and exceptional service at our salon.";
  const layout = testimonialsData.layout || "carousel";
  const columns = testimonialsData.columns || 2;
  const autoplay = testimonialsData.autoplay !== false;
  const autoplayDelay = testimonialsData.autoplayDelay || 5000;
  const showRating = testimonialsData.showRating !== false;
  const showService = testimonialsData.showService || false;
  const showDate = testimonialsData.showDate || false;
  
  // Get testimonials
  const allTestimonials = testimonialsData.testimonials || [];
  const maxItems = testimonialsData.maxItems;
  const testimonials = maxItems ? allTestimonials.slice(0, maxItems) : allTestimonials;

  // Auto-play functionality for carousel
  useEffect(() => {
    if (autoplay && layout === "carousel" && testimonials.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prevIndex) => 
          prevIndex === testimonials.length - 1 ? 0 : prevIndex + 1
        );
      }, autoplayDelay);

      return () => clearInterval(interval);
    }
  }, [autoplay, autoplayDelay, testimonials.length, layout]);

  const nextTestimonial = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === testimonials.length - 1 ? 0 : prevIndex + 1
    );
  };

  const prevTestimonial = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? testimonials.length - 1 : prevIndex - 1
    );
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  const renderTestimonialCard = (testimonial: Testimonial, index: number) => (
    <Card 
      key={testimonial.id} 
      className="h-full"
      data-testid={`testimonial-card-${testimonial.id}`}
    >
      <CardContent className="p-6">
        {/* Quote Icon */}
        <Quote 
          className="w-8 h-8 mb-4 opacity-20"
          style={{ color: theme?.colors?.primary }}
        />
        
        {/* Rating */}
        {showRating && (
          <div 
            className="flex items-center gap-1 mb-4"
            data-testid={`testimonial-rating-${testimonial.id}`}
          >
            {renderStars(testimonial.rating)}
            <span className="text-sm text-gray-600 ml-2">
              ({testimonial.rating}/5)
            </span>
          </div>
        )}
        
        {/* Review Text */}
        <p 
          className="text-gray-700 mb-6 leading-relaxed"
          data-testid={`testimonial-review-${testimonial.id}`}
        >
          "{testimonial.review}"
        </p>
        
        {/* Author Info */}
        <div className="flex items-center">
          <Avatar className="w-12 h-12 mr-4">
            <AvatarImage 
              src={testimonial.avatarUrl} 
              alt={testimonial.name}
              data-testid={`testimonial-avatar-${testimonial.id}`}
            />
            <AvatarFallback data-testid={`testimonial-initials-${testimonial.id}`}>
              {getInitials(testimonial.name)}
            </AvatarFallback>
          </Avatar>
          
          <div>
            <div 
              className="font-medium"
              data-testid={`testimonial-name-${testimonial.id}`}
            >
              {testimonial.name}
            </div>
            
            {testimonial.location && (
              <div 
                className="text-sm text-gray-500"
                data-testid={`testimonial-location-${testimonial.id}`}
              >
                {testimonial.location}
              </div>
            )}
            
            {showService && testimonial.service && (
              <div 
                className="text-sm"
                style={{ color: theme?.colors?.primary }}
                data-testid={`testimonial-service-${testimonial.id}`}
              >
                {testimonial.service}
              </div>
            )}
            
            {showDate && testimonial.date && (
              <div 
                className="text-xs text-gray-400"
                data-testid={`testimonial-date-${testimonial.id}`}
              >
                {formatDate(testimonial.date)}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const gridClasses = {
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  };

  return (
    <section className={`testimonials-section py-16 ${className}`} data-testid="testimonials-section">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          {subtitle && (
            <div 
              className="text-sm font-medium uppercase tracking-wide mb-4"
              style={{ color: theme?.colors?.primary }}
              data-testid="testimonials-subtitle"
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
            data-testid="testimonials-title"
          >
            {title}
          </h2>
          
          {description && (
            <p 
              className="text-lg max-w-3xl mx-auto"
              style={{ color: theme?.colors?.textSecondary }}
              data-testid="testimonials-description"
            >
              {description}
            </p>
          )}
        </div>

        {/* Testimonials Display */}
        {testimonials.length > 0 ? (
          <>
            {layout === "carousel" ? (
              /* Carousel Layout */
              <div className="relative max-w-4xl mx-auto" data-testid="testimonials-carousel">
                <div className="overflow-hidden">
                  <div 
                    className="flex transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateX(-${currentIndex * 100}%)` }}
                  >
                    {testimonials.map((testimonial, index) => (
                      <div key={testimonial.id} className="w-full flex-shrink-0 px-4">
                        {renderTestimonialCard(testimonial, index)}
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Navigation Buttons */}
                {testimonials.length > 1 && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4"
                      onClick={prevTestimonial}
                      data-testid="testimonials-prev"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4"
                      onClick={nextTestimonial}
                      data-testid="testimonials-next"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </>
                )}
                
                {/* Dots Indicator */}
                {testimonials.length > 1 && (
                  <div className="flex justify-center gap-2 mt-6">
                    {testimonials.map((_, index) => (
                      <button
                        key={index}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          index === currentIndex ? 'bg-gray-800' : 'bg-gray-300'
                        }`}
                        onClick={() => setCurrentIndex(index)}
                        data-testid={`testimonial-dot-${index}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Grid Layout */
              <div 
                className={`grid gap-6 ${gridClasses[columns]}`}
                data-testid="testimonials-grid"
              >
                {testimonials.map((testimonial, index) => 
                  renderTestimonialCard(testimonial, index)
                )}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500" data-testid="no-testimonials-message">
              No testimonials to display.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}