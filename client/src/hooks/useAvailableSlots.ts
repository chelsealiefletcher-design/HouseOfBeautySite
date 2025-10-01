import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

interface AvailabilityParams {
  slug: string;
  date?: Date;
  serviceIds?: string[];
  staffMemberId?: string;
}

interface TimeSlot {
  time: string;
  startTime: string;
  endTime: string;
  staffMemberId?: string;
  staffName?: string;
}

interface AvailabilityResponse {
  date: string;
  dayName: string;
  available: boolean;
  totalDuration: number;
  services: Array<{
    id: string;
    name: string;
    duration: number;
  }>;
  slots: TimeSlot[];
  businessHours?: {
    open: string;
    close: string;
  };
  message?: string;
}

export function useAvailableSlots({ slug, date, serviceIds, staffMemberId }: AvailabilityParams) {
  return useQuery<AvailabilityResponse>({
    queryKey: ['/api/public/site', slug, 'availability', {
      date: date ? format(date, 'yyyy-MM-dd') : undefined,
      serviceIds: serviceIds?.join(','),
      staffMemberId
    }],
    queryFn: async () => {
      if (!date || !serviceIds || serviceIds.length === 0) {
        return {
          date: date ? format(date, 'yyyy-MM-dd') : '',
          dayName: date ? format(date, 'EEEE').toLowerCase() : '',
          available: false,
          totalDuration: 0,
          services: [],
          slots: [],
          message: 'Please select a service and date'
        };
      }

      const params = new URLSearchParams({
        date: format(date, 'yyyy-MM-dd'),
      });

      // Add service IDs
      if (serviceIds.length === 1) {
        params.append('serviceId', serviceIds[0]);
      } else {
        params.append('serviceIds', serviceIds.join(','));
      }

      // Add staff member if specified
      if (staffMemberId && staffMemberId !== 'any') {
        params.append('staffMemberId', staffMemberId);
      }

      const response = await fetch(`/api/public/site/${slug}/availability?${params}`);
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to fetch available slots');
      }

      const data = await response.json();
      
      // Transform slots to include time field extracted from startTime (in UTC)
      if (data.slots) {
        data.slots = data.slots.map((slot: any) => {
          const slotDate = new Date(slot.startTime);
          // Extract time in HH:mm format using UTC to match server expectations
          const hours = slotDate.getUTCHours().toString().padStart(2, '0');
          const minutes = slotDate.getUTCMinutes().toString().padStart(2, '0');
          return {
            ...slot,
            time: `${hours}:${minutes}`
          };
        });
      }
      
      return data;
    },
    enabled: !!slug && !!date && !!serviceIds && serviceIds.length > 0,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
  });
}
