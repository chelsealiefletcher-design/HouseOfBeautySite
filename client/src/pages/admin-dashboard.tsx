import { useQuery } from "@tanstack/react-query";
import { ContextualAppShell } from "@/components/layout/ContextualAppShell";
import { StatsCards } from "@/components/admin/stats-cards";
import { RecentSalons } from "@/components/admin/recent-salons";
import { OnboardingModal } from "@/components/onboarding/onboarding-modal";
import { useState } from "react";
import type { Salon } from "@shared/schema";

// Transform Salon data to SalonWithWebsite format
interface SalonWithWebsite {
  id: string;
  name: string;
  slug: string;
  address?: string;
  paymentModel: string;
  subscriptionFee?: number;
  status: string;
  website?: {
    published: boolean;
    templateKey: string;
    lastUpdated: string;
  } | null;
}

interface PlatformStats {
  totalSalons: number;
  totalUsers: number;
  totalBookings: number;
  monthlyRevenue: number;
}

export default function AdminDashboard() {
  const [showOnboarding, setShowOnboarding] = useState(false);

  const { data: stats, isLoading: statsLoading } = useQuery<PlatformStats>({
    queryKey: ["/api/platform/stats"],
  });

  const { data: salons, isLoading: salonsLoading } = useQuery<Salon[]>({
    queryKey: ["/api/salons"],
  });

  return (
    <ContextualAppShell onAddSalon={() => setShowOnboarding(true)}>
      {/* Page Header */}
      <div className="bg-card border-b border-border">
        <div className="px-4 sm:px-6 py-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-dashboard-title">
              Platform Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">Manage your multi-salon beauty platform</p>
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="p-4 sm:p-6 space-y-6">
        <StatsCards stats={stats} isLoading={statsLoading} />
        <RecentSalons 
          salons={
            salons?.map((salon): SalonWithWebsite => ({
              id: salon.id,
              name: salon.name,
              slug: salon.slug,
              address: salon.address || undefined,
              paymentModel: salon.paymentModel,
              subscriptionFee: salon.subscriptionFee ? Number(salon.subscriptionFee) : undefined,
              status: salon.status,
              website: null // TODO: Implement website tracking
            })) || []
          } 
          isLoading={salonsLoading} 
        />
      </div>

      {showOnboarding && (
        <OnboardingModal onClose={() => setShowOnboarding(false)} />
      )}
    </ContextualAppShell>
  );
}
