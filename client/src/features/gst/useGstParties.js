import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createGstParty,
  deleteGstParty,
  getGstParties,
  updateGstParty,
} from '@/services/gstPartyService';

export const gstPartyKeys = {
  all: ['gst-parties'],
  list: (params) => ['gst-parties', 'list', params],
};

export function useGstPartiesQuery(params = {}) {
  return useQuery({
    queryKey: gstPartyKeys.list(params),
    queryFn: () => getGstParties(params),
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
