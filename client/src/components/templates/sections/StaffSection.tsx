import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface StaffSectionProps {
  data?: {
    title?: string;
    subtitle?: string;
    description?: string;
    staff?: any[];
    showBio?: boolean;
    showSpecialties?: boolean;
    layout?: "grid" | "list";
    columns?: number;
    salon?: any;
  };
  theme?: any;
  className?: string;
}

export function StaffSection({ data = {}, className = "" }: StaffSectionProps) {
  const {
    title = "Meet Our Team",
    subtitle,
    description,
    staff = [],
    showBio = true,
    showSpecialties = true,
    layout = "grid",
    columns = 3,
  } = data;

  const gridCols = {
    2: "md:grid-cols-2",
    3: "md:grid-cols-2 lg:grid-cols-3",
    4: "md:grid-cols-2 lg:grid-cols-4",
  }[columns] || "md:grid-cols-3";

  if (staff.length === 0) {
    return null;
  }

  return (
    <section className={`py-20 md:py-28 bg-muted/30 ${className}`} data-testid="staff-section">
      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          {subtitle && (
            <p className="text-sm md:text-base tracking-[0.3em] uppercase font-medium text-primary" data-testid="staff-subtitle">
              {subtitle}
            </p>
          )}
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground" data-testid="staff-title">
            {title}
          </h2>
          {description && (
            <p className="text-lg text-muted-foreground leading-relaxed" data-testid="staff-description">
              {description}
            </p>
          )}
        </div>

        <div className={`grid grid-cols-1 ${gridCols} gap-8`}>
          {staff.map((member) => {
            const initials = `${member.user?.firstName?.[0] || ''}${member.user?.lastName?.[0] || ''}`.toUpperCase() || 'S';
            
            return (
              <Card
                key={member.id}
                className="group border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl text-center"
                data-testid={`staff-card-${member.id}`}
              >
                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-col items-center space-y-4">
                    <Avatar className="w-24 h-24 border-4 border-primary/20 group-hover:border-primary/50 transition-all">
                      <AvatarImage src={member.user?.profileImageUrl} alt={`${member.user?.firstName} ${member.user?.lastName}`} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>

                    <div className="space-y-1">
                      <h3 className="text-xl font-semibold text-foreground" data-testid={`staff-name-${member.id}`}>
                        {member.user?.firstName} {member.user?.lastName}
                      </h3>
                      {member.user?.role === 'staff_member' && (
                        <p className="text-sm text-muted-foreground">Beauty Specialist</p>
                      )}
                    </div>
                  </div>

                  {showSpecialties && member.specialties && member.specialties.length > 0 && (
                    <div className="pt-4 border-t border-border" data-testid={`staff-specialties-${member.id}`}>
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Specialties</p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {member.specialties.slice(0, 3).map((specialty: string, idx: number) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-primary/10 text-primary text-xs rounded-full"
                          >
                            {specialty}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
