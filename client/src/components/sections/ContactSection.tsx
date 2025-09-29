import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Phone, Mail, Clock, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { SectionProps } from "@/components/templates/TemplateRegistry";

interface ContactData {
  title?: string;
  subtitle?: string;
  description?: string;
  showContactForm?: boolean;
  showMap?: boolean;
  showBusinessInfo?: boolean;
  showHours?: boolean;
  mapEmbedUrl?: string;
  mapWidth?: string;
  mapHeight?: string;
  formTitle?: string;
  formDescription?: string;
  businessHours?: {
    [key: string]: string;
  };
  salon?: any;
}

interface ContactForm {
  name: string;
  email: string;
  phone: string;
  message: string;
}

export function ContactSection({ data, theme, className = "" }: SectionProps) {
  const contactData = data as ContactData;
  const { toast } = useToast();
  const [formData, setFormData] = useState<ContactForm>({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Enhanced professional default values
  const title = contactData.title || "Visit Our Sanctuary";
  const subtitle = contactData.subtitle || "CONNECT WITH US";
  const description = contactData.description || "Ready to begin your beauty journey? Contact our friendly team to schedule your personalized consultation and discover the perfect treatments for you.";
  const showContactForm = contactData.showContactForm !== false;
  const showMap = contactData.showMap !== false;
  const showBusinessInfo = contactData.showBusinessInfo !== false;
  const showHours = contactData.showHours !== false;
  const formTitle = contactData.formTitle || "Book Your Consultation";
  const formDescription = contactData.formDescription || "Share your beauty goals with us and we'll create the perfect experience for you.";
  
  const salon = contactData.salon || {};
  
  // Default business hours
  const defaultHours = {
    Monday: "9:00 AM - 6:00 PM",
    Tuesday: "9:00 AM - 6:00 PM", 
    Wednesday: "9:00 AM - 6:00 PM",
    Thursday: "9:00 AM - 6:00 PM",
    Friday: "9:00 AM - 6:00 PM",
    Saturday: "9:00 AM - 4:00 PM",
    Sunday: "Closed",
  };
  
  const businessHours = contactData.businessHours || defaultHours;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // In a real implementation, this would send to an API endpoint
      // For now, we'll simulate a successful submission
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Message sent!",
        description: "Thank you for your message. We'll get back to you soon.",
      });
      
      // Reset form
      setFormData({
        name: "",
        email: "",
        phone: "",
        message: "",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMapEmbedUrl = () => {
    if (contactData.mapEmbedUrl) return contactData.mapEmbedUrl;
    
    // Only generate embed URL if we have a real API key
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (salon.address && apiKey && apiKey !== 'YOUR_API_KEY') {
      const encodedAddress = encodeURIComponent(salon.address);
      return `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodedAddress}`;
    }
    
    return undefined;
  };

  return (
    <section className={`contact-section py-16 bg-gray-50 ${className}`} data-testid="contact-section">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          {subtitle && (
            <div 
              className="text-sm font-medium uppercase tracking-wide mb-4"
              style={{ color: theme?.colors?.primary }}
              data-testid="contact-subtitle"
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
            data-testid="contact-title"
          >
            {title}
          </h2>
          
          {description && (
            <p 
              className="text-lg max-w-3xl mx-auto"
              style={{ color: theme?.colors?.textSecondary }}
              data-testid="contact-description"
            >
              {description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Information */}
          <div className="space-y-8">
            {/* Business Info */}
            {showBusinessInfo && (
              <Card data-testid="business-info-card">
                <CardHeader>
                  <CardTitle>Get in Touch</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {salon.address && (
                    <div className="flex items-start gap-3" data-testid="business-address">
                      <MapPin className="h-5 w-5 mt-1 text-gray-500" />
                      <div>
                        <div className="font-medium">Address</div>
                        <div className="text-gray-600">{salon.address}</div>
                      </div>
                    </div>
                  )}
                  
                  {salon.phone && (
                    <div className="flex items-center gap-3" data-testid="business-phone">
                      <Phone className="h-5 w-5 text-gray-500" />
                      <div>
                        <div className="font-medium">Phone</div>
                        <a 
                          href={`tel:${salon.phone}`}
                          className="text-gray-600 hover:text-blue-600"
                        >
                          {salon.phone}
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {salon.email && (
                    <div className="flex items-center gap-3" data-testid="business-email">
                      <Mail className="h-5 w-5 text-gray-500" />
                      <div>
                        <div className="font-medium">Email</div>
                        <a 
                          href={`mailto:${salon.email}`}
                          className="text-gray-600 hover:text-blue-600"
                        >
                          {salon.email}
                        </a>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Business Hours */}
            {showHours && (
              <Card data-testid="business-hours-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Business Hours
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(businessHours).map(([day, hours]) => (
                      <div 
                        key={day}
                        className="flex justify-between"
                        data-testid={`business-hours-${day.toLowerCase()}`}
                      >
                        <span className="font-medium">{day}</span>
                        <span className="text-gray-600">{hours}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Map */}
            {showMap && getMapEmbedUrl() && (
              <Card data-testid="map-card">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Find Us</span>
                    {salon.address && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(salon.address)}`;
                          window.open(url, '_blank');
                        }}
                        data-testid="open-maps-button"
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Open in Maps
                      </Button>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <iframe
                    src={getMapEmbedUrl()}
                    width={contactData.mapWidth || "100%"}
                    height={contactData.mapHeight || "300"}
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="rounded-b-lg"
                    data-testid="map-iframe"
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Contact Form */}
          {showContactForm && (
            <Card data-testid="contact-form-card">
              <CardHeader>
                <CardTitle>{formTitle}</CardTitle>
                {formDescription && (
                  <p className="text-gray-600">{formDescription}</p>
                )}
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6" data-testid="contact-form">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium mb-1">
                        Name *
                      </label>
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        data-testid="contact-form-name"
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium mb-1">
                        Phone
                      </label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleInputChange}
                        data-testid="contact-form-phone"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-1">
                      Email *
                    </label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      data-testid="contact-form-email"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="message" className="block text-sm font-medium mb-1">
                      Message *
                    </label>
                    <Textarea
                      id="message"
                      name="message"
                      rows={5}
                      required
                      value={formData.message}
                      onChange={handleInputChange}
                      data-testid="contact-form-message"
                    />
                  </div>
                  
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                    data-testid="contact-form-submit"
                  >
                    {isSubmitting ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}