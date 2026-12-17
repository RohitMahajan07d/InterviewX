import API from './api.js';

export const getDashboardAnalytics = async () => {
  const response = await API.get('/history/analytics');
  return response.data.data;
};

export const getHistory = async (page = 1, limit = 10) => {
  const response = await API.get('/history', { params: { page, limit } });
  return response.data.data;
};

export const deleteHistoryItem = async (id) => {
  const response = await API.delete(`/history/${id}`);
  return response.data.data;
};

export const clearHistory = async () => {
  const response = await API.delete('/history/clear');
  return response.data.data;
};