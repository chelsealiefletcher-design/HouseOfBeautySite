import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SectionProps } from "@/components/templates/TemplateRegistry";

interface StaffMember {
  id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  profileImageUrl?: string;
  bio?: string;
  specialties?: string[];
  workingHours?: any;
  title?: string;
  experience?: string;
  email?: string;
  phone?: string;
}

interface StaffData {
  title?: string;
  subtitle?: string;
  description?: string;
  staff?: StaffMember[];
  showSpecialties?: boolean;
  showBio?: boolean;
  showContact?: boolean;
  layout?: "grid" | "carousel" | "list";
  columns?: 2 | 3 | 4;
  maxItems?: number;
  showBookingButton?: boolean;
  salon?: any;
}

export function StaffSection({ data, theme, className = "" }: SectionProps) {
  const staffData = data as StaffData;
  
  // Enhanced professional default values
  const title = staffData.title || "Meet Our Artisans";
  const subtitle = staffData.subtitle || "EXPERT BEAUTY PROFESSIONALS";
  const description = staffData.description || "Our talented team of certified beauty experts brings years of specialized training and passion to deliver exceptional, personalized services tailored to your unique needs.";
  const layout = staffData.layout || "grid";
  const columns = staffData.columns || 3;
  const showSpecialties = staffData.showSpecialties !== false;
  const showBio = staffData.showBio !== false;
  const showContact = staffData.showContact || false;
  const showBookingButton = staffData.showBookingButton || false;
  
  // Get staff members
  const allStaff = staffData.staff || [];
  const maxItems = staffData.maxItems;
  const staff = maxItems ? allStaff.slice(0, maxItems) : allStaff;

  // Grid classes based on columns
  const gridClasses = {
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  };

  const getFullName = (member: StaffMember) => {
    if (member.name) return member.name;
    return `${member.firstName || ""} ${member.lastName || ""}`.trim() || "Staff Member";
  };

  const getInitials = (member: StaffMember) => {
    const fullName = getFullName(member);
    return fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const handleBookWithStaff = (member: StaffMember) => {
    // Navigate to booking page with staff pre-selected
    const bookingUrl = `/site/${staffData.salon?.slug}/booking?staff=${member.id}`;
    window.location.href = bookingUrl;
  };

  return (
    <section className={`staff-section py-16 bg-gray-50 ${className}`} data-testid="staff-section">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          {subtitle && (
            <div 
              className="text-sm font-medium uppercase tracking-wide mb-4"
              style={{ color: theme?.colors?.primary }}
              data-testid="staff-subtitle"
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
            data-testid="staff-title"
          >
            {title}
          </h2>
          
          {description && (
            <p 
              className="text-lg max-w-3xl mx-auto"
              style={{ color: theme?.colors?.textSecondary }}
              data-testid="staff-description"
            >
              {description}
            </p>
          )}
        </div>

        {/* Staff Grid */}
        {staff.length > 0 ? (
          <div 
            className={`grid gap-8 ${layout === "grid" ? gridClasses[columns] : "grid-cols-1"}`}
            data-testid="staff-grid"
          >
            {staff.map((member) => (
              <Card 
                key={member.id} 
                className="text-center hover:shadow-lg transition-shadow duration-300"
                data-testid={`staff-card-${member.id}`}
              >
                <CardHeader className="pb-4">
                  {/* Avatar */}
                  <div className="mx-auto mb-4">
                    <Avatar className="w-24 h-24 mx-auto">
                      <AvatarImage 
                        src={member.profileImageUrl} 
                        alt={getFullName(member)}
                        data-testid={`staff-avatar-${member.id}`}
                      />
                      <AvatarFallback 
                        className="text-lg"
                        data-testid={`staff-initials-${member.id}`}
                      >
                        {getInitials(member)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  
                  {/* Name and Title */}
                  <CardTitle 
                    className="text-xl"
                    data-testid={`staff-name-${member.id}`}
                  >
                    {getFullName(member)}
                  </CardTitle>
                  
                  {member.title && (
                    <CardDescription 
                      className="text-sm font-medium"
                      style={{ color: theme?.colors?.primary }}
                      data-testid={`staff-title-${member.id}`}
                    >
                      {member.title}
                    </CardDescription>
                  )}
                  
                  {member.experience && (
                    <CardDescription 
                      className="text-sm"
                      data-testid={`staff-experience-${member.id}`}
                    >
                      {member.experience}
                    </CardDescription>
                  )}
                </CardHeader>
                
                <CardContent>
                  {/* Bio */}
                  {showBio && member.bio && (
                    <p 
                      className="text-sm text-gray-600 mb-4"
                      data-testid={`staff-bio-${member.id}`}
                    >
                      {member.bio}
                    </p>
                  )}
                  
                  {/* Specialties */}
                  {showSpecialties && member.specialties && member.specialties.length > 0 && (
                    <div className="mb-4">
                      <div className="text-sm font-medium mb-2">Specialties:</div>
                      <div 
                        className="flex flex-wrap gap-1 justify-center"
                        data-testid={`staff-specialties-${member.id}`}
                      >
                        {member.specialties.map((specialty, index) => (
                          <Badge 
                            key={index}
                            variant="secondary"
                            className="text-xs"
                          >
                            {specialty}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Contact Info */}
                  {showContact && (member.email || member.phone) && (
                    <div className="text-sm text-gray-600 mb-4">
                      {member.email && (
                        <div data-testid={`staff-email-${member.id}`}>
                          {member.email}
                        </div>
                      )}
                      {member.phone && (
                        <div data-testid={`staff-phone-${member.id}`}>
                          {member.phone}
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Booking Button */}
                  {showBookingButton && (
                    <Button
                      size="sm"
                      onClick={() => handleBookWithStaff(member)}
                      data-testid={`staff-book-${member.id}`}
                    >
                      Book with {getFullName(member).split(" ")[0]}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500" data-testid="no-staff-message">
              No staff members to display.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}