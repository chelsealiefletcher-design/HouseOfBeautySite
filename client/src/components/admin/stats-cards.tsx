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
        {[1, 2, 3, 4].map((i) => {
          const colors = [
            'bg-gradient-to-br from-blue-50/80 to-blue-100/40 dark:from-blue-900/30 dark:to-blue-800/20 border border-blue-200/50 dark:border-blue-800/50',
            'bg-gradient-to-br from-green-50/80 to-emerald-100/40 dark:from-green-900/30 dark:to-emerald-800/20 border border-green-200/50 dark:border-green-800/50',
            'bg-gradient-to-br from-orange-50/80 to-amber-100/40 dark:from-orange-900/30 dark:to-amber-800/20 border border-orange-200/50 dark:border-orange-800/50',
            'bg-gradient-to-br from-purple-50/80 to-purple-100/40 dark:from-purple-900/30 dark:to-purple-800/20 border border-purple-200/50 dark:border-purple-800/50'
          ];
          return (
            <Card key={i} className={`relative overflow-hidden backdrop-blur-sm shadow-lg p-4 sm:p-6 ${colors[i - 1]}`}>
              <div className="space-y-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-4 w-24" />
              </div>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      <Card className="group relative overflow-hidden bg-gradient-to-br from-blue-50/80 to-blue-100/40 dark:from-blue-900/30 dark:to-blue-800/20 border border-blue-200/50 dark:border-blue-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105 p-4 sm:p-6">
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="flex items-start sm:items-center justify-between relative">
          <div className="flex-1 min-w-0">
            <p className="text-blue-700 dark:text-blue-300 text-sm font-semibold tracking-wide">Total Salons</p>
            <p className="text-2xl sm:text-3xl font-bold text-blue-900 dark:text-blue-100 mt-1 tracking-tight" data-testid="text-total-salons">
              {stats?.totalSalons || 0}
            </p>
            <div className="flex items-center gap-1 mt-1 sm:mt-2">
              <div className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full">
                ↗ +3
              </div>
              <span className="text-xs text-blue-600/70 dark:text-blue-400/70">this month</span>
            </div>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/20 rounded-xl flex items-center justify-center flex-shrink-0 ml-3 shadow-lg">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
        </div>
      </Card>

      <Card className="group relative overflow-hidden bg-gradient-to-br from-green-50/80 to-emerald-100/40 dark:from-green-900/30 dark:to-emerald-800/20 border border-green-200/50 dark:border-green-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105 p-4 sm:p-6">
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="flex items-start sm:items-center justify-between relative">
          <div className="flex-1 min-w-0">
            <p className="text-green-700 dark:text-green-300 text-sm font-semibold tracking-wide">Monthly Revenue</p>
            <p className="text-2xl sm:text-3xl font-bold text-green-900 dark:text-green-100 mt-1 truncate tracking-tight" data-testid="text-monthly-revenue">
              £{stats?.monthlyRevenue?.toLocaleString() || '0'}
            </p>
            <div className="flex items-center gap-1 mt-1 sm:mt-2">
              <div className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full">
                ↗ +12.5%
              </div>
              <span className="text-xs text-green-600/70 dark:text-green-400/70">from last month</span>
            </div>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500/20 rounded-xl flex items-center justify-center flex-shrink-0 ml-3 shadow-lg">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      </Card>

      <Card className="group relative overflow-hidden bg-gradient-to-br from-orange-50/80 to-amber-100/40 dark:from-orange-900/30 dark:to-amber-800/20 border border-orange-200/50 dark:border-orange-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105 p-4 sm:p-6">
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="flex items-start sm:items-center justify-between relative">
          <div className="flex-1 min-w-0">
            <p className="text-orange-700 dark:text-orange-300 text-sm font-semibold tracking-wide">Active Bookings</p>
            <p className="text-2xl sm:text-3xl font-bold text-orange-900 dark:text-orange-100 mt-1 tracking-tight" data-testid="text-active-bookings">
              {stats?.totalBookings?.toLocaleString() || '0'}
            </p>
            <div className="flex items-center gap-1 mt-1 sm:mt-2">
              <div className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full">
                ↗ +8.2%
              </div>
              <span className="text-xs text-orange-600/70 dark:text-orange-400/70">this week</span>
            </div>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-orange-500/20 rounded-xl flex items-center justify-center flex-shrink-0 ml-3 shadow-lg">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600 dark:text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        </div>
      </Card>

      <Card className="group relative overflow-hidden bg-gradient-to-br from-purple-50/80 to-purple-100/40 dark:from-purple-900/30 dark:to-purple-800/20 border border-purple-200/50 dark:border-purple-800/50 backdrop-blur-sm hover:shadow-xl transition-all duration-300 hover:scale-105 p-4 sm:p-6">
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="flex items-start sm:items-center justify-between relative">
          <div className="flex-1 min-w-0">
            <p className="text-purple-700 dark:text-purple-300 text-sm font-semibold tracking-wide">Platform Users</p>
            <p className="text-2xl sm:text-3xl font-bold text-purple-900 dark:text-purple-100 mt-1 tracking-tight" data-testid="text-platform-users">
              {stats?.totalUsers?.toLocaleString() || '0'}
            </p>
            <div className="flex items-center gap-1 mt-1 sm:mt-2">
              <div className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full">
                ↗ +24
              </div>
              <span className="text-xs text-purple-600/70 dark:text-purple-400/70">today</span>
            </div>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-500/20 rounded-xl flex items-center justify-center flex-shrink-0 ml-3 shadow-lg">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
        </div>
      </Card>
    </div>
  );
}
