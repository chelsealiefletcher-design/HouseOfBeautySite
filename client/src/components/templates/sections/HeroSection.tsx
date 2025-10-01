import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface HeroSectionProps {
  data?: {
    title?: string;
    subtitle?: string;
    description?: string;
    primaryCTA?: {
      text: string;
      link: string;
    };
    secondaryCTA?: {
      text: string;
      link: string;
    };
    salon?: any;
  };
  theme?: any;
  className?: string;
}

export function HeroSection({ data = {}, className = "" }: HeroSectionProps) {
  const {
    title = "Welcome",
    subtitle,
    description,
    primaryCTA,
    secondaryCTA,
  } = data;

  return (
    <div
      className={`relative min-h-[55vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-background via-background/98 to-primary/5 dark:from-gray-900 dark:via-gray-900/98 dark:to-primary/10 ${className}`}
      data-testid="hero-section"
    >
      <div className="container relative z-10 px-4 py-20 md:py-28">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          {subtitle && (
            <p
              className="text-sm md:text-base tracking-[0.3em] uppercase font-medium text-primary"
              data-testid="hero-subtitle"
            >
              {subtitle}
            </p>
          )}

          <h1
            className="font-serif text-3xl md:text-5xl font-bold text-foreground dark:text-white leading-tight"
            data-testid="hero-title"
          >
            {title}
          </h1>

          {description && (
            <p
              className="text-lg text-muted-foreground dark:text-gray-300 leading-relaxed"
              data-testid="hero-description"
            >
              {description}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
            {primaryCTA && (
              <Link href={primaryCTA.link}>
                <Button
                  size="lg"
                  className="bg-primary text-white hover:bg-primary/90 dark:bg-primary dark:text-white dark:hover:bg-primary/90 px-8 py-3 text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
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
                  className="border-2 border-primary/30 text-foreground hover:bg-primary/10 hover:border-primary/50 dark:border-primary/40 dark:text-white dark:hover:bg-primary/10 dark:hover:border-primary/60 px-8 py-3 text-base font-semibold transition-all duration-200"
                  data-testid="hero-secondary-cta"
                >
                  {secondaryCTA.text}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Bottom fade for smooth transition */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background dark:from-gray-900 to-transparent pointer-events-none" aria-hidden="true" />
    </div>
  );
}
