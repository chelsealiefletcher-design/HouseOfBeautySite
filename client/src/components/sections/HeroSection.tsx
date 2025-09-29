import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Phone, MapPin, Clock } from "lucide-react";
import type { SectionProps } from "@/components/templates/TemplateRegistry";

interface HeroData {
  title?: string;
  subtitle?: string;
  description?: string;
  primaryCTA?: {
    text: string;
    link: string;
    style?: "primary" | "secondary" | "outline";
  };
  secondaryCTA?: {
    text: string;
    link: string;
    style?: "primary" | "secondary" | "outline";
  };
  backgroundImage?: string;
  backgroundType?: "image" | "gradient" | "color";
  backgroundColor?: string;
  textColor?: string;
  overlay?: boolean;
  overlayOpacity?: number;
  alignment?: "left" | "center" | "right";
  height?: "small" | "medium" | "large" | "full";
  showTrustBadges?: boolean;
  showContactInfo?: boolean;
  showOpenHours?: boolean;
  videoUrl?: string;
  salon?: any;
}

export function HeroSection({ data, theme, className = "" }: SectionProps) {
  const heroData = data as HeroData;
  const salon = heroData.salon || {};

  // Default values
  const title = heroData.title || salon.name || "Welcome to Our Salon";
  const subtitle = heroData.subtitle || "";
  const description = heroData.description || salon.description || "Experience premium beauty and wellness services";
  const alignment = heroData.alignment || "center";
  const height = heroData.height || "large";
  const backgroundType = heroData.backgroundType || "gradient";
  const overlay = heroData.overlay !== false;
  const overlayOpacity = heroData.overlayOpacity || 0.4;

  // Height classes
  const heightClasses = {
    small: "min-h-[400px]",
    medium: "min-h-[500px]",
    large: "min-h-[600px]",
    full: "min-h-screen",
  };

  // Alignment classes
  const alignmentClasses = {
    left: "text-left items-start",
    center: "text-center items-center",
    right: "text-right items-end",
  };

  // Background styles
  const getBackgroundStyles = (): React.CSSProperties => {
    switch (backgroundType) {
      case "image":
        return {
          backgroundImage: heroData.backgroundImage ? `url(${heroData.backgroundImage})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        };
      case "gradient":
        return {
          background: `linear-gradient(135deg, ${theme?.colors?.primary || '#f97316'}, ${theme?.colors?.secondary || '#f3f4f6'})`,
        };
      case "color":
        return {
          backgroundColor: heroData.backgroundColor || theme?.colors?.primary || '#f97316',
        };
      default:
        return {};
    }
  };

  const buttonStyle = (style?: string) => {
    switch (style) {
      case "secondary":
        return "secondary";
      case "outline":
        return "outline";
      default:
        return "default";
    }
  };

  return (
    <section 
      className={`hero-section relative flex items-center justify-center ${heightClasses[height]} ${className}`}
      style={getBackgroundStyles()}
      data-testid="hero-section"
    >
      {/* Overlay */}
      {overlay && (backgroundType === "image" || backgroundType === "gradient") && (
        <div 
          className="absolute inset-0 bg-black"
          style={{ opacity: overlayOpacity }}
        />
      )}

      {/* Content */}
      <div className={`relative z-10 max-w-6xl mx-auto px-4 flex flex-col ${alignmentClasses[alignment]}`}>
        
        {/* Trust Badges */}
        {heroData.showTrustBadges && (
          <div className="flex flex-wrap justify-center gap-3 mb-6">
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm">
              <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
              4.9/5 Rating
            </Badge>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm">
              <MapPin className="h-3 w-3 mr-1" />
              Premium Location
            </Badge>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm">
              <Clock className="h-3 w-3 mr-1" />
              Same Day Booking
            </Badge>
          </div>
        )}
        {subtitle && (
          <div 
            className="text-sm font-medium uppercase tracking-wide mb-4 opacity-90"
            style={{ color: heroData.textColor || "white" }}
            data-testid="hero-subtitle"
          >
            {subtitle}
          </div>
        )}
        
        <h1 
          className="text-4xl md:text-5xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight"
          style={{ 
            color: heroData.textColor || "white",
            fontFamily: theme?.typography?.headingFont || theme?.typography?.fontFamily,
            textShadow: '0 2px 4px rgba(0,0,0,0.3)'
          }}
          data-testid="hero-title"
        >
          {title}
        </h1>
        
        {description && (
          <p 
            className="text-lg md:text-xl lg:text-2xl mb-8 max-w-3xl opacity-95 leading-relaxed"
            style={{ 
              color: heroData.textColor || "white",
              textShadow: '0 1px 2px rgba(0,0,0,0.2)'
            }}
            data-testid="hero-description"
          >
            {description}
          </p>
        )}

        {/* CTA Buttons */}
        {(heroData.primaryCTA || heroData.secondaryCTA) && (
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {heroData.primaryCTA && (
              <Button
                variant={buttonStyle(heroData.primaryCTA.style) as any}
                size="lg"
                className="text-lg px-10 py-7 font-semibold shadow-2xl hover:scale-105 transition-all duration-200 backdrop-blur-sm"
                onClick={() => {
                  if (heroData.primaryCTA?.link.startsWith('http')) {
                    window.open(heroData.primaryCTA.link, '_blank');
                  } else {
                    window.location.href = heroData.primaryCTA?.link || '#';
                  }
                }}
                data-testid="hero-primary-cta"
              >
                {heroData.primaryCTA.text}
              </Button>
            )}
            
            {heroData.secondaryCTA && (
              <Button
                variant={buttonStyle(heroData.secondaryCTA.style) as any}
                size="lg"
                className="text-lg px-10 py-7 font-semibold shadow-xl hover:scale-105 transition-all duration-200 backdrop-blur-sm border-2 border-white/30"
                onClick={() => {
                  if (heroData.secondaryCTA?.link.startsWith('http')) {
                    window.open(heroData.secondaryCTA.link, '_blank');
                  } else {
                    window.location.href = heroData.secondaryCTA?.link || '#';
                  }
                }}
                data-testid="hero-secondary-cta"
              >
                {heroData.secondaryCTA.text}
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}