import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Phone, MapPin, Clock } from "lucide-react";
import { useLocation } from "wouter";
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
  const [, setLocation] = useLocation();

  // Enhanced professional default values
  const title = heroData.title || salon.name || "Transform Your Beauty";
  const subtitle = heroData.subtitle || "PREMIUM BEAUTY & WELLNESS";
  const description = heroData.description || salon.description || "Discover exceptional beauty treatments crafted by skilled professionals in a luxurious, relaxing environment designed to enhance your natural radiance.";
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
      className={`hero-section relative flex items-center justify-center ${heightClasses[height]} overflow-hidden ${className}`}
      style={getBackgroundStyles()}
      data-testid="hero-section"
    >
      {/* Enhanced overlay with gradient */}
      {overlay && (backgroundType === "image" || backgroundType === "gradient") && (
        <div className="absolute inset-0">
          <div 
            className="absolute inset-0 bg-gradient-to-br from-black/40 via-black/30 to-black/50"
            style={{ opacity: overlayOpacity }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        </div>
      )}

      {/* Enhanced content with backdrop blur */}
      <div className={`relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col ${alignmentClasses[alignment]}`}>
        <div className="backdrop-blur-sm bg-white/5 dark:bg-black/10 rounded-3xl p-8 sm:p-12 border border-white/20 shadow-2xl">
        
        {/* Enhanced Trust Badges */}
        {heroData.showTrustBadges && (
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            <Badge variant="secondary" className="bg-white/25 text-white border-white/40 backdrop-blur-md shadow-lg hover:bg-white/30 transition-all duration-200 px-4 py-2">
              <Star className="h-4 w-4 mr-2 fill-yellow-400 text-yellow-400" />
              4.9/5 Rating
            </Badge>
            <Badge variant="secondary" className="bg-white/25 text-white border-white/40 backdrop-blur-md shadow-lg hover:bg-white/30 transition-all duration-200 px-4 py-2">
              <MapPin className="h-4 w-4 mr-2" />
              Premium Location
            </Badge>
            <Badge variant="secondary" className="bg-white/25 text-white border-white/40 backdrop-blur-md shadow-lg hover:bg-white/30 transition-all duration-200 px-4 py-2">
              <Clock className="h-4 w-4 mr-2" />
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
          className="text-4xl md:text-6xl lg:text-7xl xl:text-8xl font-bold mb-8 leading-tight tracking-tight animate-in slide-in-from-bottom-4 duration-1000"
          style={{ 
            color: heroData.textColor || "white",
            fontFamily: theme?.typography?.headingFont || theme?.typography?.fontFamily,
            textShadow: '0 4px 20px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.2)'
          }}
          data-testid="hero-title"
        >
          {title}
        </h1>
        
        {description && (
          <p 
            className="text-lg md:text-xl lg:text-2xl mb-10 max-w-4xl opacity-95 leading-relaxed animate-in slide-in-from-bottom-6 duration-1000 delay-300"
            style={{ 
              color: heroData.textColor || "white",
              textShadow: '0 2px 8px rgba(0,0,0,0.3)'
            }}
            data-testid="hero-description"
          >
            {description}
          </p>
        )}

        {/* Enhanced CTA Buttons with professional defaults */}
        {(heroData.primaryCTA || heroData.secondaryCTA || (!heroData.primaryCTA && !heroData.secondaryCTA)) && (
          <div className="flex flex-col sm:flex-row gap-6 justify-center animate-in slide-in-from-bottom-8 duration-1000 delay-500">
            {(heroData.primaryCTA || (!heroData.primaryCTA && !heroData.secondaryCTA)) && (
              <Button
                variant={buttonStyle(heroData.primaryCTA?.style) as any}
                size="lg"
                className="text-lg px-12 py-8 font-semibold shadow-2xl hover:shadow-3xl hover:scale-105 active:scale-95 transition-all duration-300 backdrop-blur-md bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 border-0 text-white"
                onClick={() => {
                  const ctaLink = heroData.primaryCTA?.link || (salon.slug ? `/site/${salon.slug}/booking` : '/booking');
                  if (ctaLink.startsWith('http')) {
                    window.open(ctaLink, '_blank', 'noopener,noreferrer');
                  } else {
                    setLocation(ctaLink);
                  }
                }}
                data-testid="hero-primary-cta"
              >
                {heroData.primaryCTA?.text || "Book Your Experience"}
              </Button>
            )}
            
            {(heroData.secondaryCTA || (!heroData.primaryCTA && !heroData.secondaryCTA)) && (
              <Button
                variant="outline"
                size="lg"
                className="text-lg px-12 py-8 font-semibold shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 backdrop-blur-md border-2 border-white/50 bg-white/10 hover:bg-white/20 text-white hover:text-white"
                onClick={() => {
                  const ctaLink = heroData.secondaryCTA?.link || (salon.slug ? `/site/${salon.slug}/services` : '/services');
                  if (ctaLink.startsWith('http')) {
                    window.open(ctaLink, '_blank', 'noopener,noreferrer');
                  } else {
                    setLocation(ctaLink);
                  }
                }}
                data-testid="hero-secondary-cta"
              >
                {heroData.secondaryCTA?.text || "View Our Services"}
              </Button>
            )}
          </div>
        )}
        </div>
      </div>
    </section>
  );
}