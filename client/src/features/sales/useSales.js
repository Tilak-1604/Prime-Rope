import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createSale,
  deleteSale,
  fetchSales,
  fetchSaleSuggestions,
  updateSale,
} from '@/services/saleService';

export const SALE_QUERY_KEYS = {
  all: ['sales'],
  list: (params) => ['sales', 'list', params],
  suggestions: () => ['sales', 'suggestions'],
};

function invalidateSaleDependents(queryClient) {
  queryClient.invalidateQueries({ queryKey: SALE_QUERY_KEYS.all });
  queryClient.invalidateQueries({ queryKey: ['karigar'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  queryClient.invalidateQueries({ queryKey: ['gst-parties'] });
}

export function useSalesQuery(params) {
  return useQuery({
    queryKey: SALE_QUERY_KEYS.list(params),
    queryFn: () => fetchSales(params),
    placeholderData: (prev) => prev,
  });
}

export function useSaleSuggestionsQuery(enabled = true) {
  return useQuery({
    queryKey: SALE_QUERY_KEYS.suggestions(),
    queryFn: fetchSaleSuggestions,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useCreateSaleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSale,
    onSuccess: () => invalidateSaleDependents(queryClient),
  });
}

export function useUpdateSaleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateSale(id, payload),
    onSuccess: () => invalidateSaleDependents(queryClient),
  });
}

export function useDeleteSaleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSale,
    onSuccess: () => invalidateSaleDependents(queryClient),
  });
}
