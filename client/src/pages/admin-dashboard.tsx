import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/admin/sidebar";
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
    <div className="flex h-screen bg-background">
      <Sidebar onAddSalon={() => setShowOnboarding(true)} />
      
      <div className="flex-1 lg:ml-64">
        {/* Top Header Bar */}
        <header className="bg-card border-b border-border">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-semibold text-foreground" data-testid="text-dashboard-title">
                  Platform Dashboard
                </h1>
                <p className="text-muted-foreground mt-1">Manage your multi-salon beauty platform</p>
              </div>
              <div className="flex items-center space-x-4">
                {/* Search */}
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Search salons..." 
                    className="w-64 pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-ring focus:border-ring"
                    data-testid="input-search"
                  />
                  <svg className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                
                {/* Notifications */}
                <button 
                  className="relative p-2 text-muted-foreground hover:text-foreground"
                  data-testid="button-notifications"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-3.5-3.5a50.002 50.002 0 00-3.5-3.5H8l3.5 3.5L15 17z" />
                  </svg>
                  <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-destructive"></span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="flex-1 overflow-y-auto p-6">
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
        </main>
      </div>

      {showOnboarding && (
        <OnboardingModal onClose={() => setShowOnboarding(false)} />
      )}
    </div>
  );
}
