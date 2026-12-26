import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createGstParty,
  createPartyPayment,
  deleteGstParty,
  deletePartyPayment,
  getGstParties,
  getGstPartyDetail,
  updateGstParty,
  updatePartyPayment,
} from '@/services/gstPartyService';

export const gstPartyKeys = {
  all: ['gst-parties'],
  list: (params) => ['gst-parties', 'list', params],
  detail: (id) => ['gst-parties', 'detail', id],
};

export function useGstPartiesQuery(params = {}, enabled = true) {
  return useQuery({
    queryKey: gstPartyKeys.list(params),
    queryFn: () => getGstParties(params),
    enabled,
  });
}

export function useGstPartyDetailQuery(id, enabled = true) {
  return useQuery({
    queryKey: gstPartyKeys.detail(id),
    queryFn: () => getGstPartyDetail(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateGstPartyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGstParty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: gstPartyKeys.all });
    },
  });
}

export function useUpdateGstPartyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateGstParty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: gstPartyKeys.all });
    },
  });
}

export function useDeleteGstPartyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteGstParty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: gstPartyKeys.all });
    },
  });
}

export function useCreatePartyPaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPartyPayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: gstPartyKeys.all });
    },
  });
}

export function useUpdatePartyPaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updatePartyPayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: gstPartyKeys.all });
    },
  });
}

export function useDeletePartyPaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePartyPayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: gstPartyKeys.all });
    },
  });
}
