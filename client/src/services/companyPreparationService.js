import API from './api.js';

const getData = (response) => response.data.data;

export const getCompanies = async () => getData(await API.get('/companies'));

export const getCompany = async (slug) =>
  getData(await API.get(`/companies/${encodeURIComponent(slug)}`));

export const getCompanyQuestions = async (slug, params) =>
  getData(
    await API.get(`/companies/${encodeURIComponent(slug)}/questions`, { params })
  );

export const getQuestion = async (id) =>
  getData(await API.get(`/questions/${encodeURIComponent(id)}`));

export const getBookmarks = async () => getData(await API.get('/users/me/bookmarks'));

export const addBookmark = async (id) =>
  getData(await API.post(`/questions/${encodeURIComponent(id)}/bookmark`));

export const removeBookmark = async (id) =>
  getData(await API.delete(`/questions/${encodeURIComponent(id)}/bookmark`));

export const markPracticed = async (id) =>
  getData(await API.patch(`/questions/${encodeURIComponent(id)}/practice`));
