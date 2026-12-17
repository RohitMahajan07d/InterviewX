import mongoose from 'mongoose';
import * as preparationPlanService from '../services/preparationPlan.service.js';
import * as preparationAnalyticsService from '../services/preparationAnalytics.service.js';

const respondWithError = (res, error) => {
  if (Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 500) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    console.error('Preparation planner request failed', {
      stage: error.failureStage || 'mongoose_validation',
      httpStatus: error.providerHttpStatus || 400,
      providerCode: error.providerCode || null,
      failureCode: error.failureCode || null,
    });
    return res.status(400).json({
      success: false,
      message: 'The request contains invalid preparation data.',
    });
  }
  console.error('Preparation planner request failed', {
    stage: error.failureStage || 'request',
    httpStatus: error.providerHttpStatus || error.statusCode || 500,
    providerCode: error.providerCode || null,
    failureCode: error.failureCode || null,
  });
  return res.status(error.statusCode === 502 || error.statusCode === 503 ? error.statusCode : 500).json({
    success: false,
    message:
      error.statusCode === 502 || error.statusCode === 503
        ? error.message
        : 'Unable to complete this preparation request right now.',
  });
};

const handle = (action) => async (req, res) => {
  try {
    const data = await action(req);
    return res.json({ success: true, data });
  } catch (error) {
    return respondWithError(res, error);
  }
};

export const getCurrentPlan = handle((req) =>
  preparationPlanService.getCurrentPreparationPlan(req.user._id)
);

export const listPlans = handle((req) =>
  preparationPlanService.listPreparationPlans(req.user._id)
);

export const createPlan = async (req, res) => {
  try {
    const plan = await preparationPlanService.createPreparationPlan(req.user._id, req.body);
    return res.status(201).json({ success: true, data: plan });
  } catch (error) {
    return respondWithError(res, error);
  }
};

export const getPlan = handle((req) =>
  preparationPlanService.getPlanForUser(req.params.planId, req.user._id)
);

export const regeneratePlan = handle((req) =>
  preparationPlanService.regeneratePreparationPlan(
    req.user._id,
    req.params.planId,
    req.body || {}
  )
);

export const savePlanPreferences = handle((req) =>
  preparationPlanService.savePreparationPreferences(
    req.user._id,
    req.params.planId,
    req.body
  )
);

export const getTasks = handle((req) =>
  preparationPlanService.getPreparationTasks(
    req.user._id,
    req.params.planId,
    req.query.day
  )
);

export const getTask = handle((req) =>
  preparationPlanService.getPreparationTask(
    req.user._id,
    req.params.planId,
    req.params.taskId
  )
);

export const completeTask = handle((req) => {
  if (
    !req.body ||
    typeof req.body !== 'object' ||
    Array.isArray(req.body) ||
    Object.keys(req.body).some((key) => key !== 'status') ||
    !['in_progress', 'completed'].includes(req.body.status)
  ) {
    const error = new Error('Task status must be in progress or completed.');
    error.statusCode = 400;
    throw error;
  }
  return preparationPlanService.updatePreparationTask(
    req.user._id,
    req.params.planId,
    req.params.taskId,
    req.body.status
  );
});

export const recordPracticeAttempt = async (req, res) => {
  try {
    const result = await preparationPlanService.recordPracticeAttempt(
      req.user._id,
      req.params.id,
      req.body
    );
    return res.status(result.duplicate ? 200 : 201).json({ success: true, data: result });
  } catch (error) {
    return respondWithError(res, error);
  }
};

export const getProgress = handle(async (req) => {
  const analytics = await preparationAnalyticsService.getPreparationAnalytics(
    req.user._id,
    req.params.planId
  );
  return {
    ...analytics.progress,
    technologies: analytics.technologies,
    activityTimeline: analytics.activityTimeline,
  };
});

export const getTopics = handle((req) =>
  preparationAnalyticsService.getTopicAnalysis(req.user._id)
);

export const getPreparationPerformance = handle((req) =>
  preparationAnalyticsService.getPreparationPerformance(req.user._id)
);

export const getReadiness = handle(async (req) => {
  const analytics = await preparationAnalyticsService.getPreparationAnalytics(
    req.user._id,
    req.params.planId
  );
  return {
    readiness: analytics.readiness,
    assessment: analytics.assessment,
    topics: analytics.topics,
  };
});

export const getRecommendations = handle((req) =>
  preparationAnalyticsService.getPersonalizedRecommendations(
    req.user._id,
    req.params.planId
  )
);
