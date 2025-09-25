import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface StatsCardsProps {
  stats?: {
    totalSalons: number;
    totalUsers: number;
    totalBookings: number;
    monthlyRevenue: number;
  };
  isLoading: boolean;
}

export function StatsCards({ stats, isLoading }: StatsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="p-4 sm:p-6">
            <Skeleton className="h-4 w-20 mb-2" />
            <Skeleton className="h-6 sm:h-8 w-16 mb-2" />
            <Skeleton className="h-3 w-24" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      <Card className="p-4 sm:p-6">
        <div className="flex items-start sm:items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-muted-foreground text-sm font-medium">Total Salons</p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1" data-testid="text-total-salons">
              {stats?.totalSalons || 0}
            </p>
            <p className="text-chart-2 text-xs sm:text-sm mt-1 sm:mt-2">+3 this month</p>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0 ml-3">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
        </div>
      </Card>

      <Card className="p-4 sm:p-6">
        <div className="flex items-start sm:items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-muted-foreground text-sm font-medium">Monthly Revenue</p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 truncate" data-testid="text-monthly-revenue">
              £{stats?.monthlyRevenue?.toLocaleString() || '0'}
            </p>
            <p className="text-chart-2 text-xs sm:text-sm mt-1 sm:mt-2">+12.5% from last month</p>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-chart-2/10 rounded-lg flex items-center justify-center flex-shrink-0 ml-3">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-chart-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      </Card>

      <Card className="p-4 sm:p-6">
        <div className="flex items-start sm:items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-muted-foreground text-sm font-medium">Active Bookings</p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1" data-testid="text-active-bookings">
              {stats?.totalBookings?.toLocaleString() || '0'}
            </p>
            <p className="text-chart-1 text-xs sm:text-sm mt-1 sm:mt-2">+8.2% this week</p>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-chart-1/10 rounded-lg flex items-center justify-center flex-shrink-0 ml-3">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-chart-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        </div>
      </Card>

      <Card className="p-4 sm:p-6">
        <div className="flex items-start sm:items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-muted-foreground text-sm font-medium">Platform Users</p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1" data-testid="text-platform-users">
              {stats?.totalUsers?.toLocaleString() || '0'}
            </p>
            <p className="text-chart-2 text-xs sm:text-sm mt-1 sm:mt-2">+24 today</p>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-chart-4/10 rounded-lg flex items-center justify-center flex-shrink-0 ml-3">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-chart-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
        </div>
      </Card>
    </div>
  );
}
