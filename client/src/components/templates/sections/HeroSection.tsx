import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Star, MapPin, Clock } from "lucide-react";

interface HeroSectionProps {
  data?: {
    title?: string;
    subtitle?: string;
    description?: string;
    primaryCTA?: {
      text: string;
      link: string;
      style?: "primary" | "outline";
    };
    secondaryCTA?: {
      text: string;
      link: string;
      style?: "primary" | "outline";
    };
    backgroundImage?: string;
    backgroundType?: "image" | "gradient" | "solid";
    overlay?: boolean;
    overlayOpacity?: number;
    showTrustBadges?: boolean;
    showContactInfo?: boolean;
    height?: "small" | "medium" | "large" | "full";
    textColor?: "white" | "dark";
    salon?: any;
  };
  theme?: any;
  className?: string;
}

export function HeroSection({ data = {}, className = "" }: HeroSectionProps) {
  const {
    title,
    subtitle,
    description,
    primaryCTA,
    secondaryCTA,
    backgroundImage,
    backgroundType = "gradient",
    overlay = true,
    overlayOpacity = 0.4,
    showTrustBadges = true,
    showContactInfo = true,
    height = "large",
    textColor = "white",
    salon,
  } = data;

  const heightClasses = {
    small: "min-h-[50vh]",
    medium: "min-h-[60vh]",
    large: "min-h-[80vh]",
    full: "min-h-screen",
  };

  const getBackgroundStyle = () => {
    if (backgroundType === "image" && backgroundImage) {
      return {
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      };
    }
    if (backgroundType === "gradient") {
      return {
        background: "linear-gradient(135deg, hsl(var(--primary) / 0.95) 0%, hsl(var(--primary) / 0.7) 100%)",
      };
    }
    return {
      background: "hsl(var(--background))",
    };
  };

  const textColorClass = textColor === "white" ? "text-white" : "text-foreground";

  return (
    <section
      className={`relative ${heightClasses[height]} flex items-center justify-center overflow-hidden ${className}`}
      style={getBackgroundStyle()}
      data-testid="hero-section"
    >
      {overlay && backgroundType === "image" && (
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/60"
          style={{ opacity: overlayOpacity }}
          aria-hidden="true"
        />
      )}

      <div className="container relative z-10 px-4 py-20 md:py-32">
        <div className="max-w-5xl mx-auto text-center space-y-8">
          {subtitle && (
            <p
              className={`text-sm md:text-base tracking-[0.3em] uppercase font-medium ${textColorClass} opacity-90`}
              data-testid="hero-subtitle"
            >
              {subtitle}
            </p>
          )}

          <h1
            className={`font-serif text-4xl md:text-6xl lg:text-7xl font-bold ${textColorClass} leading-tight`}
            data-testid="hero-title"
          >
            {title}
          </h1>

          {description && (
            <p
              className={`text-lg md:text-xl max-w-3xl mx-auto ${textColorClass} opacity-90 leading-relaxed`}
              data-testid="hero-description"
            >
              {description}
            </p>
          )}

          {showTrustBadges && (
            <div className="flex flex-wrap gap-4 justify-center items-center pt-4">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm`}>
                <Star className={`w-5 h-5 ${textColor === "white" ? "text-yellow-400" : "text-yellow-600"} fill-current`} />
                <span className={`text-sm font-medium ${textColorClass}`}>4.9/5 Rating</span>
              </div>
              {salon?.address && (
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm`}>
                  <MapPin className={`w-5 h-5 ${textColorClass}`} />
                  <span className={`text-sm font-medium ${textColorClass}`}>Premium Location</span>
                </div>
              )}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm`}>
                <Clock className={`w-5 h-5 ${textColorClass}`} />
                <span className={`text-sm font-medium ${textColorClass}`}>Same Day Booking</span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
            {primaryCTA && (
              <Link href={primaryCTA.link}>
                <Button
                  size="lg"
                  className={`${
                    primaryCTA.style === "outline"
                      ? "bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary"
                      : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-xl hover:shadow-2xl"
                  } px-8 py-6 text-lg font-semibold transition-all duration-300 transform hover:scale-105`}
                  data-testid="hero-primary-cta"
                >
                  {primaryCTA.text}
                </Button>
              </Link>
            )}
            {secondaryCTA && (
              <Link href={secondaryCTA.link}>
                <Button
                  size="lg"
                  variant={secondaryCTA.style === "outline" ? "outline" : "default"}
                  className={`${
                    textColor === "white"
                      ? "border-white text-white hover:bg-white hover:text-primary"
                      : "border-foreground text-foreground hover:bg-foreground hover:text-background"
                  } px-8 py-6 text-lg font-semibold transition-all duration-300`}
                  data-testid="hero-secondary-cta"
                >
                  {secondaryCTA.text}
                </Button>
              </Link>
            )}
          </div>

          {showContactInfo && salon && (
            <div className={`pt-8 ${textColorClass} opacity-80`}>
              <p className="text-sm md:text-base">
                {salon.phone && <span className="mr-6">{salon.phone}</span>}
                {salon.email && <span>{salon.email}</span>}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent pointer-events-none" aria-hidden="true" />
    </section>
  );
}
