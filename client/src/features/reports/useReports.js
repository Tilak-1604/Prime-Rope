import { useQuery } from '@tanstack/react-query';
import { fetchReportPreview } from '@/services/reportService';

export function useReportPreviewQuery(params) {
  return useQuery({
    queryKey: ['reports', 'preview', params],
    queryFn: () => fetchReportPreview(params),
    placeholderData: (prev) => prev,
  });
}
