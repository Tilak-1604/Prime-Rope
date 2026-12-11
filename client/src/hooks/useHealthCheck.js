import { useQuery } from '@tanstack/react-query';
import { fetchHealthStatus } from '@/services/healthService';

export function useHealthCheck() {
  return useQuery({
    queryKey: ['system-health'],
    queryFn: fetchHealthStatus,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
