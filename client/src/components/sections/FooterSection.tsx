import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { MapPin, Phone, Mail, Facebook, Instagram, Twitter, Youtube, Linkedin } from "lucide-react";
import type { SectionProps } from "@/components/templates/TemplateRegistry";

interface FooterLink {
  label: string;
  url: string;
  external?: boolean;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

interface SocialLink {
  platform: "facebook" | "instagram" | "twitter" | "youtube" | "linkedin";
  url: string;
}

interface FooterData {
  columns?: FooterColumn[];
  socialLinks?: SocialLink[];
  showNewsletter?: boolean;
  newsletterTitle?: string;
  newsletterDescription?: string;
  showBusinessInfo?: boolean;
  showCopyright?: boolean;
  copyrightText?: string;
  backgroundColor?: string;
  textColor?: string;
  linkColor?: string;
  salon?: any;
}

const socialIcons = {
  facebook: Facebook,
  instagram: Instagram,
  twitter: Twitter,
  youtube: Youtube,
  linkedin: Linkedin,
};

export function FooterSection({ data, theme, className = "" }: SectionProps) {
  const footerData = data as FooterData;
  
  // Default values
  const showNewsletter = footerData.showNewsletter !== false;
  const showBusinessInfo = footerData.showBusinessInfo !== false;
  const showCopyright = footerData.showCopyright !== false;
  const newsletterTitle = footerData.newsletterTitle || "Beauty Insider";
  const newsletterDescription = footerData.newsletterDescription || "Join our exclusive community for beauty tips, seasonal offers, and early access to new treatments and services.";
  
  const salon = footerData.salon || {};
  
  // Default footer columns
  const defaultColumns: FooterColumn[] = [
    {
      title: "Services",
      links: [
        { label: "All Services", url: `/site/${salon.slug}/services` },
        { label: "Book Appointment", url: `/site/${salon.slug}/booking` },
      ],
    },
    {
      title: "About",
      links: [
        { label: "Our Story", url: `/site/${salon.slug}/about` },
        { label: "Our Team", url: `/site/${salon.slug}/about#team` },
      ],
    },
    {
      title: "Contact",
      links: [
        { label: "Contact Us", url: `/site/${salon.slug}#contact` },
        { label: "Location", url: `/site/${salon.slug}#location` },
      ],
    },
  ];
  
  const columns = footerData.columns || defaultColumns;
  const socialLinks = footerData.socialLinks || [];
  
  const currentYear = new Date().getFullYear();
  const copyrightText = footerData.copyrightText || 
    `© ${currentYear} ${salon.name || "Salon"}. All rights reserved.`;

  const backgroundColor = footerData.backgroundColor || theme?.colors?.text || "#1f2937";
  const textColor = footerData.textColor || "white";
  const linkColor = footerData.linkColor || theme?.colors?.primary || "#f97316";

  const handleNewsletterSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // In a real implementation, this would handle newsletter subscription
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email');
    console.log('Newsletter subscription:', email);
    // Show success message or handle submission
  };

  return (
    <footer 
      className={`footer-section ${className}`}
      style={{ 
        backgroundColor,
        color: textColor,
      }}
      data-testid="footer-section"
    >
      <div className="container mx-auto px-4">
        {/* Main Footer Content */}
        <div className="py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Business Info */}
            {showBusinessInfo && (
              <div className="space-y-4" data-testid="footer-business-info">
                <div>
                  <h3 className="text-xl font-bold mb-4">
                    {salon.name || "Our Salon"}
                  </h3>
                  {salon.description && (
                    <p className="text-sm opacity-80 mb-4">
                      {salon.description}
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  {salon.address && (
                    <div className="flex items-start gap-2 text-sm" data-testid="footer-address">
                      <MapPin className="h-4 w-4 mt-0.5 opacity-80" />
                      <span className="opacity-80">{salon.address}</span>
                    </div>
                  )}
                  
                  {salon.phone && (
                    <div className="flex items-center gap-2 text-sm" data-testid="footer-phone">
                      <Phone className="h-4 w-4 opacity-80" />
                      <a 
                        href={`tel:${salon.phone}`}
                        className="opacity-80 hover:opacity-100 transition-opacity"
                      >
                        {salon.phone}
                      </a>
                    </div>
                  )}
                  
                  {salon.email && (
                    <div className="flex items-center gap-2 text-sm" data-testid="footer-email">
                      <Mail className="h-4 w-4 opacity-80" />
                      <a 
                        href={`mailto:${salon.email}`}
                        className="opacity-80 hover:opacity-100 transition-opacity"
                      >
                        {salon.email}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer Columns */}
            {columns.map((column, index) => (
              <div key={index} className="space-y-4" data-testid={`footer-column-${index}`}>
                <h4 className="font-semibold text-lg">{column.title}</h4>
                <ul className="space-y-2">
                  {column.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <a
                        href={link.url}
                        target={link.external ? "_blank" : undefined}
                        rel={link.external ? "noopener noreferrer" : undefined}
                        className="text-sm opacity-80 hover:opacity-100 transition-opacity"
                        style={{ 
                          color: textColor,
                          textDecoration: 'none'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = linkColor;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = textColor;
                        }}
                        data-testid={`footer-link-${index}-${linkIndex}`}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Newsletter */}
            {showNewsletter && (
              <div className="space-y-4" data-testid="footer-newsletter">
                <h4 className="font-semibold text-lg">{newsletterTitle}</h4>
                <p className="text-sm opacity-80">{newsletterDescription}</p>
                
                <form onSubmit={handleNewsletterSubmit} className="space-y-2">
                  <Input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    required
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                    data-testid="newsletter-email-input"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full"
                    style={{ backgroundColor: linkColor }}
                    data-testid="newsletter-submit-button"
                  >
                    Subscribe
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>

        <Separator className="opacity-20" />

        {/* Bottom Footer */}
        <div className="py-6 flex flex-col md:flex-row justify-between items-center">
          {/* Copyright */}
          {showCopyright && (
            <div className="text-sm opacity-80 mb-4 md:mb-0" data-testid="footer-copyright">
              {copyrightText}
            </div>
          )}

          {/* Social Links */}
          {socialLinks.length > 0 && (
            <div className="flex items-center gap-4" data-testid="footer-social-links">
              {socialLinks.map((social, index) => {
                const IconComponent = socialIcons[social.platform];
                return (
                  <a
                    key={index}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-80 hover:opacity-100 transition-opacity"
                    style={{ color: textColor }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = linkColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = textColor;
                    }}
                    data-testid={`footer-social-${social.platform}`}
                  >
                    <IconComponent className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}