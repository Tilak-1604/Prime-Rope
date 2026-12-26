import { apiClient } from './api';

export async function getGstParties(params = {}) {
  return apiClient.get('/gst-parties', { params });
}

export async function getGstPartyDetail(id) {
  return apiClient.get(`/gst-parties/${id}`);
}

export async function createGstParty(payload) {
  return apiClient.post('/gst-parties', payload);
}

export async function updateGstParty({ id, payload }) {
  return apiClient.patch(`/gst-parties/${id}`, payload);
}

export async function deleteGstParty(id) {
  return apiClient.delete(`/gst-parties/${id}`);
}

export async function createPartyPayment({ partyId, payload }) {
  return apiClient.post(`/gst-parties/${partyId}/payments`, payload);
}

export async function updatePartyPayment({ partyId, paymentId, payload }) {
  return apiClient.patch(`/gst-parties/${partyId}/payments/${paymentId}`, payload);
}

export async function deletePartyPayment({ partyId, paymentId }) {
  return apiClient.delete(`/gst-parties/${partyId}/payments/${paymentId}`);
}
