import mongoose from 'mongoose';
import InterviewQuestion from '../models/InterviewQuestion.model.js';
import PreparationPracticeAttempt from '../models/PreparationPracticeAttempt.model.js';
import UserPreparationPlan from '../models/UserPreparationPlan.model.js';
import BookmarkedQuestion from '../models/BookmarkedQuestion.model.js';
import { createPublishedQuestionFilter, QUESTION_CATEGORIES } from '../constants/companyPreparation.js';
import { generateContent } from '../config/gemini.config.js';
import {
  calculatePreparationProgress,
  calculateReadiness,
  calculateTopicPerformance,
} from './preparationAnalytics.utils.js';
import { generateWithRetries, parseRoadmapJson } from './preparationPlanner.utils.js';

const requestError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const requirePlanId = (value) => {
  if (!mongoose.isObjectIdOrHexString(value)) {
    throw requestError(400, 'Invalid plan id.');
  }
  return new mongoose.Types.ObjectId(value);
};

const getOwnedPlan = async (userId, planIdValue, planModel = UserPreparationPlan) => {
  const planId = requirePlanId(planIdValue);
  const plan = await planModel.findOne({ _id: planId, userId })
    .select(
      'preparationDurationDays dailyTasks technologyRoadmap selectedTechnologies completedTopics companyName jobRole title status planVersion generatedAt updatedAt'
    )
    .lean();
  if (!plan) throw requestError(404, 'Preparation plan not found.');
  return plan;
};

const topicKey = (technology, topic) =>
  `${String(technology).toLocaleLowerCase('en-US')}:${String(topic).toLocaleLowerCase('en-US')}`;

const buildTechnologyProgress = (plan) => {
  const completedKeys = new Set(
    (plan.completedTopics || []).map((item) => topicKey(item.technology, item.topic))
  );
  const completedAtByKey = new Map();
  for (const task of plan.dailyTasks || []) {
    if (task.status !== 'completed' || !task.technology) continue;
    for (const topic of task.topics || []) {
      const key = topicKey(task.technology, topic);
      completedKeys.add(key);
      if (task.completedAt) completedAtByKey.set(key, task.completedAt);
    }
  }
  const inProgressKeys = new Set(
    (plan.dailyTasks || [])
      .filter((task) => task.status === 'in_progress')
      .flatMap((task) =>
        (task.topics || []).map((topic) => topicKey(task.technology, topic))
      )
  );

  return (plan.technologyRoadmap || []).map((technology) => {
    const topics = technology.topics.map((topic) => {
      const key = topicKey(technology.technology, topic.name);
      const completedAt = completedAtByKey.get(key) || null;
      const status = completedKeys.has(key)
        ? 'completed'
        : inProgressKeys.has(key)
          ? 'in_progress'
          : 'not_started';
      return { ...topic, status, completedAt };
    });
    const completedTopics = topics.filter((topic) => topic.status === 'completed').length;
    const inProgressTopics = topics.filter((topic) => topic.status === 'in_progress').length;
    return {
      technology: technology.technology,
      learningObjectives: technology.learningObjectives,
      totalTopics: topics.length,
      completedTopics,
      inProgressTopics,
      status:
        topics.length > 0 && completedTopics === topics.length
          ? 'completed'
          : completedTopics > 0 || inProgressTopics > 0
            ? 'in_progress'
            : 'not_started',
      topics,
    };
  });
};

const buildActivityTimeline = (plan, attempts, now = new Date()) => {
  const days = 30;
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const byDay = new Map();
  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + offset);
    byDay.set(date.toISOString().slice(0, 10), {
      date: date.toISOString().slice(0, 10),
      tasksStarted: 0,
      tasksCompleted: 0,
      practiceAttempts: 0,
      practiceSeconds: 0,
    });
  }
  const addTaskActivity = (dateValue, key) => {
    if (!dateValue) return;
    const date = new Date(dateValue).toISOString().slice(0, 10);
    const day = byDay.get(date);
    if (day) day[key] += 1;
  };
  for (const task of plan.dailyTasks || []) {
    addTaskActivity(task.startedAt, 'tasksStarted');
    addTaskActivity(task.completedAt, 'tasksCompleted');
  }
  for (const attempt of attempts) {
    if (!attempt.attemptedAt) continue;
    const date = new Date(attempt.attemptedAt).toISOString().slice(0, 10);
    const day = byDay.get(date);
    if (!day) continue;
    day.practiceAttempts += 1;
    day.practiceSeconds += attempt.durationSeconds || 0;
  }
  return [...byDay.values()];
};

const summaryFor = async (attemptModel, filter) => {
  const [summary = {}] = await attemptModel.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        correct: {
          $sum: { $cond: [{ $eq: ['$result', 'correct'] }, 1, 0] },
        },
        timeSpentSeconds: { $sum: '$durationSeconds' },
      },
    },
  ]);
  return summary;
};

const getUnscoredHistoricalPractice = async (userId, attemptModel, bookmarkModel) => {
  const [bookmarks, attemptedQuestionIds] = await Promise.all([
    bookmarkModel.find({ userId, practicedAt: { $ne: null } }).select('questionId').lean(),
    attemptModel.distinct('questionId', { userId }),
  ]);
  const attemptedIds = new Set(attemptedQuestionIds.map((id) => String(id)));
  return bookmarks.filter((bookmark) => !attemptedIds.has(String(bookmark.questionId))).length;
};

const topicAggregates = (attemptModel, userId) =>
  attemptModel.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: '$category',
        attempts: { $sum: 1 },
        correct: {
          $sum: { $cond: [{ $eq: ['$result', 'correct'] }, 1, 0] },
        },
      },
    },
  ]);

const getRecentActivityDates = (plan) => {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const dates = [];
  for (const task of plan.dailyTasks || []) {
    for (const value of [task.startedAt, task.completedAt]) {
      if (value && new Date(value).getTime() >= cutoff) {
        dates.push(new Date(value).toISOString().slice(0, 10));
      }
    }
  }
  return [...new Set(dates)];
};

const getAssessmentSummary = async (attemptModel, plan) => {
  const assessmentTasks = (plan.dailyTasks || []).filter(
    (task) =>
      ['assessment', 'mock_checkpoint'].includes(task.taskType) &&
      task.status === 'completed' &&
      Array.isArray(task.questionIds) &&
      task.questionIds.length >= 3
  );
  if (assessmentTasks.length === 0) {
    return { completedAssessments: 0, questions: 0, correct: 0, accuracyPercentage: null };
  }

  const tasksById = new Map(assessmentTasks.map((task) => [String(task._id), task]));
  const firstAttempts = await attemptModel.aggregate([
    {
      $match: {
        userId: plan.userId,
        planId: plan._id,
        taskId: { $in: assessmentTasks.map((task) => task._id) },
      },
    },
    { $sort: { attemptedAt: 1, _id: 1 } },
    {
      $group: {
        _id: { taskId: '$taskId', questionId: '$questionId' },
        result: { $first: '$result' },
      },
    },
  ]);
  const resultsByTask = new Map();
  for (const attempt of firstAttempts) {
    const taskId = String(attempt._id.taskId);
    const results = resultsByTask.get(taskId) || new Map();
    results.set(String(attempt._id.questionId), attempt.result);
    resultsByTask.set(taskId, results);
  }

  let completedAssessments = 0;
  let questions = 0;
  let correct = 0;
  for (const [taskId, task] of tasksById) {
    const results = resultsByTask.get(taskId) || new Map();
    const questionIds = [...new Set(task.questionIds.map(String))];
    if (questionIds.length < 3 || questionIds.some((id) => !results.has(id))) continue;
    completedAssessments += 1;
    questions += questionIds.length;
    correct += questionIds.filter((id) => results.get(id) === 'correct').length;
  }

  return {
    completedAssessments,
    questions,
    correct,
    accuracyPercentage: questions > 0 ? Math.round((correct / questions) * 100) : null,
  };
};

export const getPreparationAnalytics = async (
  userId,
  planIdValue,
  {
    planModel = UserPreparationPlan,
    attemptModel = PreparationPracticeAttempt,
    bookmarkModel = BookmarkedQuestion,
  } = {}
) => {
  const plan = await getOwnedPlan(userId, planIdValue, planModel);
  plan.userId = userId;
  const [planAttempts, overallAttempts, legacyPracticeCount, topicCounts] = await Promise.all([
    summaryFor(attemptModel, { userId, planId: plan._id }),
    summaryFor(attemptModel, { userId }),
    getUnscoredHistoricalPractice(userId, attemptModel, bookmarkModel),
    topicAggregates(attemptModel, userId),
  ]);

  const progress = calculatePreparationProgress(
    plan,
    planAttempts,
    overallAttempts,
    legacyPracticeCount,
    getRecentActivityDates(plan)
  );
  const topics = calculateTopicPerformance(topicCounts);
  const assessment = await getAssessmentSummary(attemptModel, plan);
  const readiness = calculateReadiness(
    progress,
    topics,
    assessment,
    getRecentActivityDates(plan)
  );
  const activityCutoff = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
  const activityAttempts = await attemptModel.find({
    userId,
    planId: plan._id,
    attemptedAt: { $gte: activityCutoff },
  })
    .select('attemptedAt durationSeconds')
    .lean();

  return {
    progress,
    topics,
    readiness,
    assessment,
    technologies: buildTechnologyProgress(plan),
    activityTimeline: buildActivityTimeline(plan, activityAttempts),
    gradingDisclaimer: 'Question results are self-assessed and are not independently graded.',
  };
};

export const getPreparationPerformance = async (
  userId,
  { planModel = UserPreparationPlan } = {}
) => {
  const plan = await planModel.findOne({ userId, status: 'active' })
    .select(
      'title companyName jobRole currentSkillLevel preparationDurationDays scheduleUnit dailyStudyHours preferredProgrammingLanguage selectedTechnologies technologyRoadmap completedTopics status planVersion generatedAt dailyTasks.day dailyTasks.status dailyTasks.startedAt dailyTasks.completedAt dailyTasks.technology dailyTasks.topics'
    )
    .lean();
  if (!plan) {
    const topicData = await getTopicAnalysis(userId);
    return {
      plan: null,
      progress: null,
      readiness: null,
      assessment: null,
      technologies: [],
      activityTimeline: [],
      topics: topicData.topics,
      disclaimer: topicData.disclaimer,
    };
  }
  const analytics = await getPreparationAnalytics(userId, plan._id, { planModel });
  return {
    plan: {
      _id: plan._id,
      title: plan.title,
      companyName: plan.companyName,
      jobRole: plan.jobRole,
      currentSkillLevel: plan.currentSkillLevel,
      preparationDurationDays: plan.preparationDurationDays,
      scheduleUnit: plan.scheduleUnit || 'daily',
      dailyStudyHours: plan.dailyStudyHours,
      preferredProgrammingLanguage: plan.preferredProgrammingLanguage,
      selectedTechnologies: plan.selectedTechnologies || [],
      planVersion: plan.planVersion,
      generatedAt: plan.generatedAt,
      status: plan.status,
    },
    ...analytics,
  };
};

const repeatedIncorrectQuestions = async (userId, attemptModel) => {
  const repeated = await attemptModel.aggregate([
    { $match: { userId } },
    { $sort: { attemptedAt: -1, _id: -1 } },
    {
      $group: {
        _id: '$questionId',
        incorrectAttempts: {
          $sum: { $cond: [{ $eq: ['$result', 'incorrect'] }, 1, 0] },
        },
        latestResult: { $first: '$result' },
      },
    },
    { $match: { incorrectAttempts: { $gte: 2 }, latestResult: 'incorrect' } },
    { $sort: { incorrectAttempts: -1 } },
    { $limit: 20 },
  ]);
  if (repeated.length === 0) return [];

  const questions = await InterviewQuestion.find({
    _id: { $in: repeated.map((item) => item._id) },
    ...createPublishedQuestionFilter(),
  })
    .select('_id title category companyId')
    .populate({ path: 'companyId', match: { isActive: true }, select: 'name slug' })
    .lean();
  const questionById = new Map(questions.filter((item) => item.companyId).map((item) => [String(item._id), item]));
  return repeated
    .filter((item) => questionById.has(String(item._id)))
    .map((item) => ({
      question: questionById.get(String(item._id)),
      incorrectAttempts: item.incorrectAttempts,
    }));
};

export const getTopicAnalysis = async (
  userId,
  { attemptModel = PreparationPracticeAttempt, bookmarkModel = BookmarkedQuestion } = {}
) => {
  const counts = await topicAggregates(attemptModel, userId);
  const [bookmarks, attemptedQuestionIds] = await Promise.all([
    bookmarkModel
      .find({ userId, practicedAt: { $ne: null } })
      .select('questionId')
      .populate({
        path: 'questionId',
        match: createPublishedQuestionFilter(),
        select: 'category',
      })
      .lean(),
    attemptModel.distinct('questionId', { userId }),
  ]);
  const attemptedIds = new Set(attemptedQuestionIds.map((id) => String(id)));
  const legacyCategories = new Map();
  for (const bookmark of bookmarks) {
    const question = bookmark.questionId;
    if (!question || attemptedIds.has(String(question._id))) continue;
    legacyCategories.set(question.category, (legacyCategories.get(question.category) || 0) + 1);
  }
  const legacyPractice = [...legacyCategories].map(([_id, count]) => ({ _id, count }));
  const topics = calculateTopicPerformance(counts, legacyPractice);
  const repeatedQuestions = await repeatedIncorrectQuestions(userId, attemptModel);
  return {
    topics,
    repeatedIncorrectQuestions: repeatedQuestions,
    disclaimer: 'Topics with fewer than three attempts are labeled as insufficient data, not weak.',
  };
};

const recommendationSchema = (eligibleCategories) => ({
  type: 'object',
  additionalProperties: false,
  required: ['recommendations'],
  properties: {
    recommendations: {
      type: 'array',
      maxItems: 5,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['category', 'title', 'reason', 'action'],
        properties: {
          category: { type: 'string', enum: eligibleCategories },
          title: { type: 'string' },
          reason: { type: 'string' },
          action: { type: 'string' },
        },
      },
    },
  },
});

export const getPersonalizedRecommendations = async (
  userId,
  planIdValue,
  { generate = generateContent } = {}
) => {
  const analytics = await getPreparationAnalytics(userId, planIdValue);
  const eligibleTopics = analytics.topics.filter(
    (topic) =>
      topic.attempts >= 3 &&
      ['weak', 'needs_revision'].includes(topic.status)
  );
  if (eligibleTopics.length === 0) {
    return {
      recommendations: [],
      message: 'Keep recording practice results. Recommendations appear when a topic has enough measured attempts.',
    };
  }

  let response;
  try {
    response = await generateWithRetries(
      generate,
      `Give up to five specific study recommendations based only on these self-assessed performance results. Do not infer weakness from missing practice. Recommend only the supplied categories with at least three attempts. Return JSON matching the response schema.\n${JSON.stringify(eligibleTopics)}`,
      {
        responseMimeType: 'application/json',
        responseJsonSchema: recommendationSchema(eligibleTopics.map((topic) => topic.category)),
        temperature: 0.2,
        maxOutputTokens: 1200,
      }
    );
  } catch {
    throw requestError(503, 'AI recommendations are temporarily unavailable. Your plan and progress are unchanged.');
  }

  let parsed;
  try {
    parsed = parseRoadmapJson(response);
  } catch {
    throw requestError(502, 'The AI recommendation response was invalid. Please try again.');
  }
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    Object.keys(parsed).some((key) => key !== 'recommendations') ||
    !Array.isArray(parsed.recommendations) ||
    parsed.recommendations.length > 5
  ) {
    throw requestError(502, 'The AI recommendation response was invalid. Please try again.');
  }

  const eligible = new Set(eligibleTopics.map((topic) => topic.category));
  const seen = new Set();
  const recommendations = parsed.recommendations.map((item) => {
    if (
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item) ||
      Object.keys(item).some(
        (key) => !['category', 'title', 'reason', 'action'].includes(key)
      ) ||
      !['category', 'title', 'reason', 'action'].every((key) =>
        Object.hasOwn(item, key)
      ) ||
      !eligible.has(item.category) ||
      seen.has(item.category) ||
      typeof item.title !== 'string' ||
      item.title.trim().length < 3 ||
      item.title.trim().length > 160 ||
      typeof item.reason !== 'string' ||
      item.reason.trim().length < 10 ||
      item.reason.trim().length > 1000 ||
      typeof item.action !== 'string' ||
      item.action.trim().length < 10 ||
      item.action.trim().length > 1000
    ) {
      throw requestError(502, 'The AI recommendation response could not be validated.');
    }
    seen.add(item.category);
    return {
      category: item.category,
      title: item.title.trim(),
      reason: item.reason.trim(),
      action: item.action.trim(),
    };
  });

  return {
    recommendations,
    basedOn: eligibleTopics,
    message: 'Recommendations are based on your recorded practice attempts.',
  };
};

export { QUESTION_CATEGORIES };
