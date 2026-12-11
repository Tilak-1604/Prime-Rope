import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createPurchase,
  deletePurchase,
  fetchPurchases,
  fetchPurchaseSuggestions,
  updatePurchase,
} from '@/services/purchaseService';

export const PURCHASE_QUERY_KEYS = {
  all: ['purchases'],
  list: (params) => ['purchases', 'list', params],
  suggestions: () => ['purchases', 'suggestions'],
};

export function usePurchasesQuery(params) {
  return useQuery({
    queryKey: PURCHASE_QUERY_KEYS.list(params),
    queryFn: () => fetchPurchases(params),
    placeholderData: (prev) => prev,
  });
}

export function usePurchaseSuggestionsQuery(enabled = true) {
  return useQuery({
    queryKey: PURCHASE_QUERY_KEYS.suggestions(),
    queryFn: fetchPurchaseSuggestions,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useCreatePurchaseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPurchase,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PURCHASE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdatePurchaseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updatePurchase(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PURCHASE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeletePurchaseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePurchase,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PURCHASE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
