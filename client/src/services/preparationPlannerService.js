import API from './api.js';

const getData = (response) => response.data.data;

export const getCurrentPreparationPlan = async () =>
  getData(await API.get('/preparation-plans/current'));

export const getPreparationPlans = async () =>
  getData(await API.get('/preparation-plans'));

export const getPreparationPlan = async (planId) =>
  getData(await API.get(`/preparation-plans/${encodeURIComponent(planId)}`));

export const createPreparationPlan = async (preferences) =>
  getData(await API.post('/preparation-plans', preferences));

export const regeneratePreparationPlan = async (planId, preferences) =>
  getData(
    await API.post(
      `/preparation-plans/${encodeURIComponent(planId)}/regenerate`,
      preferences
    )
  );

export const savePreparationPlanPreferences = async (planId, preferences) =>
  getData(
    await API.patch(
      `/preparation-plans/${encodeURIComponent(planId)}/preferences`,
      preferences
    )
  );

export const updatePreparationTask = async (planId, taskId, status) =>
  getData(
    await API.patch(
      `/preparation-plans/${encodeURIComponent(planId)}/tasks/${encodeURIComponent(taskId)}`,
      { status }
    )
  );

export const completePreparationTask = async (planId, taskId) =>
  updatePreparationTask(planId, taskId, 'completed');

export const getPreparationTask = async (planId, taskId) =>
  getData(
    await API.get(
      `/preparation-plans/${encodeURIComponent(planId)}/tasks/${encodeURIComponent(taskId)}`
    )
  );

export const recordPreparationPracticeAttempt = async (questionId, attempt) =>
  getData(
    await API.post(
      `/questions/${encodeURIComponent(questionId)}/practice-attempts`,
      attempt
    )
  );

export const getPreparationProgress = async (planId) =>
  getData(
    await API.get(`/preparation-plans/${encodeURIComponent(planId)}/progress`)
  );

export const getPreparationTopics = async () =>
  getData(await API.get('/preparation-topics'));

export const getPreparationReadiness = async (planId) =>
  getData(
    await API.get(`/preparation-plans/${encodeURIComponent(planId)}/readiness`)
  );

export const getPreparationRecommendations = async (planId) =>
  getData(
    await API.get(
      `/preparation-plans/${encodeURIComponent(planId)}/recommendations`
    )
  );

export const getPreparationPerformance = async () =>
  getData(await API.get('/preparation-performance'));
