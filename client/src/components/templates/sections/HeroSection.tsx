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
    backgroundType = "solid",
    overlay = true,
    overlayOpacity = 0.4,
    showTrustBadges = false,
    showContactInfo = true,
    height = "large",
    textColor = "dark",
    salon,
  } = data;

  const heightClasses = {
    small: "min-h-[40vh]",
    medium: "min-h-[55vh]",
    large: "min-h-[70vh]",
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
    return {};
  };

  const textColorClass = textColor === "white" && backgroundType === "image" ? "text-white" : "text-foreground dark:text-white";

  return (
    <section
      className={`relative ${heightClasses[height]} flex items-center justify-center overflow-hidden bg-background dark:bg-gray-900 ${className}`}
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

      <div className="container relative z-10 px-4 py-12 md:py-16">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          {subtitle && (
            <p
              className={`text-xs md:text-sm tracking-[0.25em] uppercase font-medium ${textColorClass} opacity-80`}
              data-testid="hero-subtitle"
            >
              {subtitle}
            </p>
          )}

          <h1
            className={`font-serif text-3xl md:text-5xl lg:text-6xl font-bold ${textColorClass} leading-tight`}
            data-testid="hero-title"
          >
            {title}
          </h1>

          {description && (
            <p
              className={`text-base md:text-lg max-w-2xl mx-auto ${textColorClass} opacity-85 leading-relaxed`}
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

          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center pt-4">
            {primaryCTA && (
              <Link href={primaryCTA.link}>
                <Button
                  size="lg"
                  className={`${
                    primaryCTA.style === "outline"
                      ? "bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  } px-8 py-3 text-base font-semibold transition-all duration-200`}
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
                  variant="outline"
                  className={`${
                    textColor === "white"
                      ? "border-white text-white hover:bg-white hover:text-primary"
                      : "border-border text-foreground hover:bg-muted"
                  } px-8 py-3 text-base font-semibold transition-all duration-200`}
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
