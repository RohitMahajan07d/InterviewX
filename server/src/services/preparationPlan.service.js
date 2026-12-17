import mongoose from 'mongoose';
import BookmarkedQuestion from '../models/BookmarkedQuestion.model.js';
import Company from '../models/Company.model.js';
import InterviewQuestion from '../models/InterviewQuestion.model.js';
import PreparationPracticeAttempt from '../models/PreparationPracticeAttempt.model.js';
import UserPreparationPlan from '../models/UserPreparationPlan.model.js';
import {
  PLAN_DURATIONS_DAYS,
  PLAN_JOB_ROLES,
  PLAN_SKILL_LEVELS,
  PREPARATION_LANGUAGES,
} from '../constants/companyPreparation.js';
import { createPublishedQuestionFilter } from '../constants/companyPreparation.js';
import {
  generateRoadmapDraft,
  resolveCompanyBySlug,
} from './preparationPlanner.ai.js';

const questionFields =
  '_id title description jobRole interviewRound category difficulty answer explanation concepts provenance verificationStatus publicationStatus sourceReference reportedAt createdAt';
const planFields =
  'title userId companyId companyName jobRole currentSkillLevel preparationDurationDays scheduleUnit dailyStudyHours preferredProgrammingLanguage selectedTechnologies savedPreferences technologyRoadmap completedTopics roadmap importantTopics finalAssessmentCriteria dailyTasks status planVersion generatedAt createdAt updatedAt';

const requestError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const requireObjectId = (value, label) => {
  if (!mongoose.isObjectIdOrHexString(value)) {
    throw requestError(400, `Invalid ${label}.`);
  }
  return new mongoose.Types.ObjectId(value);
};

const preferenceFields = new Set([
  'companySlug',
  'jobRole',
  'currentSkillLevel',
  'preparationDurationDays',
  'dailyStudyHours',
  'preferredProgrammingLanguage',
  'selectedTechnologies',
]);

const normalizeTechnologies = (value) => {
  if (!Array.isArray(value) || value.length < 1 || value.length > 7) {
    throw requestError(400, 'Select between one and seven technologies for your roadmap.');
  }
  const normalized = value.map((technology) => {
    if (typeof technology !== 'string') {
      throw requestError(400, 'Each selected technology must be text.');
    }
    const cleanTechnology = technology
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
    if (!cleanTechnology || cleanTechnology.length > 80) {
      throw requestError(400, 'Technology names must be between 1 and 80 characters.');
    }
    return cleanTechnology;
  });
  if (new Set(normalized.map((technology) => technology.toLocaleLowerCase('en-US'))).size !== normalized.length) {
    throw requestError(400, 'Remove duplicate technologies from your selection.');
  }
  return normalized;
};

export const normalizePlanPreferences = (input, defaults = {}) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw requestError(400, 'A JSON object with preparation preferences is required.');
  }
  const unexpected = Object.keys(input).find((key) => !preferenceFields.has(key));
  if (unexpected) throw requestError(400, `Unsupported preference: ${unexpected}.`);
  const values = { ...defaults, ...input };
  if (
    typeof values.companySlug !== 'string' ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.companySlug)
  ) {
    throw requestError(400, 'Select an active company.');
  }
  if (!PLAN_JOB_ROLES.includes(values.jobRole)) {
    throw requestError(400, 'Select a supported job role.');
  }
  if (!PLAN_SKILL_LEVELS.includes(values.currentSkillLevel)) {
    throw requestError(400, 'Select a supported skill level.');
  }
  if (!PLAN_DURATIONS_DAYS.includes(values.preparationDurationDays)) {
    throw requestError(400, 'Select a supported preparation duration.');
  }
  if (
    typeof values.dailyStudyHours !== 'number' ||
    !Number.isFinite(values.dailyStudyHours) ||
    values.dailyStudyHours < 0.5 ||
    values.dailyStudyHours > 8 ||
    !Number.isInteger(values.dailyStudyHours * 4)
  ) {
    throw requestError(400, 'Daily study time must be between 0.5 and 8 hours in 15-minute steps.');
  }
  if (!PREPARATION_LANGUAGES.includes(values.preferredProgrammingLanguage)) {
    throw requestError(400, 'Select a supported programming language.');
  }
  return {
    ...values,
    selectedTechnologies: normalizeTechnologies(values.selectedTechnologies),
  };
};

const savedPreferencesFor = (plan, companySlug = plan.companyId?.slug || '') => ({
  companySlug,
  jobRole: plan.jobRole,
  currentSkillLevel: plan.currentSkillLevel,
  preparationDurationDays: plan.preparationDurationDays,
  scheduleUnit: plan.scheduleUnit || 'daily',
  dailyStudyHours: plan.dailyStudyHours,
  preferredProgrammingLanguage: plan.preferredProgrammingLanguage,
  selectedTechnologies: plan.selectedTechnologies || [],
});

export const getPlanForUser = async (planIdValue, userId, planModel = UserPreparationPlan) => {
  const planId = requireObjectId(planIdValue, 'plan id');
  const plan = await planModel.findOne({ _id: planId, userId })
    .select(planFields)
    .populate({ path: 'companyId', select: 'name slug aliases' })
    .populate({
      path: 'dailyTasks.questionIds',
      match: createPublishedQuestionFilter(),
      select: questionFields,
      populate: { path: 'companyId', select: 'name slug' },
    })
    .lean();
  if (!plan) throw requestError(404, 'Preparation plan not found.');
  if (!plan.savedPreferences) plan.savedPreferences = savedPreferencesFor(plan);
  delete plan.userId;
  return plan;
};

const planSummary = (plan) => {
  const tasks = plan.dailyTasks || [];
  const scheduleUnit = plan.scheduleUnit || 'daily';
  const completedTasks = tasks.filter((task) => task.status === 'completed').length;
  const inProgressTasks = tasks.filter((task) => task.status === 'in_progress').length;
  const tasksByDay = new Map();
  for (const task of tasks) {
    const group = tasksByDay.get(task.day) || [];
    group.push(task);
    tasksByDay.set(task.day, group);
  }
  const completedDays = [...tasksByDay.values()].filter(
    (dayTasks) => dayTasks.length > 0 && dayTasks.every((task) => task.status === 'completed')
  ).length;
  const completedPeriods = completedDays;
  const completedScheduleDays =
    scheduleUnit === 'weekly'
      ? [...tasksByDay.entries()]
          .filter(([, dayTasks]) => dayTasks.length > 0 && dayTasks.every((task) => task.status === 'completed'))
          .reduce(
            (total, [startDay]) =>
              total + Math.min(7, plan.preparationDurationDays - startDay + 1),
            0
          )
      : completedPeriods;
  return {
    _id: plan._id,
    title: plan.title || `${plan.companyName} preparation plan`,
    companyId: plan.companyId,
    companyName: plan.companyName,
    jobRole: plan.jobRole,
    currentSkillLevel: plan.currentSkillLevel,
    preparationDurationDays: plan.preparationDurationDays,
    scheduleUnit,
    periodLabel: scheduleUnit === 'weekly' ? 'weeks' : 'days',
    dailyStudyHours: plan.dailyStudyHours,
    preferredProgrammingLanguage: plan.preferredProgrammingLanguage,
    selectedTechnologies: plan.selectedTechnologies || [],
    status: plan.status,
    planVersion: plan.planVersion,
    totalTasks: plan.dailyTasks?.length || 0,
    completedTasks,
    inProgressTasks,
    pendingTasks: Math.max(0, tasks.length - completedTasks - inProgressTasks),
    completedDays: completedScheduleDays,
    totalPeriods: tasksByDay.size,
    completedPeriods,
    pendingPeriods: Math.max(0, tasksByDay.size - completedPeriods),
    pendingDays: Math.max(0, plan.preparationDurationDays - completedScheduleDays),
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
  };
};

export const getCurrentPreparationPlan = async (userId) => {
  const plan = await UserPreparationPlan.findOne({ userId, status: 'active' })
    .sort({ updatedAt: -1 })
    .select('_id')
    .lean();
  return plan ? getPlanForUser(plan._id, userId) : null;
};

export const listPreparationPlans = async (userId) => {
  const plans = await UserPreparationPlan.find({ userId })
    .select(
      'title userId companyId companyName jobRole currentSkillLevel preparationDurationDays scheduleUnit dailyStudyHours preferredProgrammingLanguage selectedTechnologies status planVersion dailyTasks.day dailyTasks.status createdAt updatedAt'
    )
    .sort({ createdAt: -1 })
    .lean();
  return plans.map(planSummary);
};

const buildPlanDocument = (userId, company, preferences, draft) =>
  new UserPreparationPlan({
    title: draft.title,
    userId,
    companyId: company._id,
    companyName: company.name,
    jobRole: preferences.jobRole,
    currentSkillLevel: preferences.currentSkillLevel,
    preparationDurationDays: preferences.preparationDurationDays,
    scheduleUnit: preferences.preparationDurationDays >= 30 ? 'weekly' : 'daily',
    dailyStudyHours: preferences.dailyStudyHours,
    preferredProgrammingLanguage: preferences.preferredProgrammingLanguage,
    selectedTechnologies: preferences.selectedTechnologies,
    savedPreferences: preferences,
    roadmap: draft.roadmap,
    importantTopics: draft.importantTopics,
    technologyRoadmap: draft.technologyRoadmap,
    completedTopics: [],
    dailyTasks: draft.dailyTasks,
  });

const persistPlanVersion = async (userId, planDocument, planModel = UserPreparationPlan) => {
  const session = await mongoose.startSession();
  let planId;
  try {
    await session.withTransaction(async () => {
      const activePlan = await planModel
        .findOne({ userId, status: 'active' })
        .session(session)
        .lean();
      if (activePlan) {
        throw requestError(409, 'An active preparation plan already exists. Regenerate it instead.');
      }

      const latestPlan = await planModel
        .findOne({ userId })
        .sort({ planVersion: -1, createdAt: -1 })
        .session(session)
        .lean();
      planDocument.planVersion = (latestPlan?.planVersion || 0) + 1;
      await planDocument.save({ session });
      planId = planDocument._id;
    });
  } catch (error) {
    if (!error.statusCode || error.statusCode >= 500) {
      error.failureStage =
        error instanceof mongoose.Error.ValidationError
          ? 'mongoose_validation'
          : 'mongodb_persistence';
    }
    throw error;
  } finally {
    await session.endSession();
  }
  try {
    return await getPlanForUser(planId, userId, planModel);
  } catch (error) {
    error.failureStage = 'mongodb_readback';
    throw error;
  }
};

const createPlanDraft = async (userId, preferences) => {
  const company = await resolveCompanyBySlug(preferences.companySlug);
  const draft = await generateRoadmapDraft({ company, preferences });
  const document = buildPlanDocument(userId, company, preferences, draft);
  try {
    await document.validate();
  } catch {
    const error = requestError(
      502,
      'The generated preparation plan failed validation and was not saved.'
    );
    error.failureStage = 'mongoose_validation';
    throw error;
  }
  return document;
};

export const createPreparationPlan = async (userId, input) => {
  const preferences = normalizePlanPreferences(input);
  const activePlan = await UserPreparationPlan.exists({ userId, status: 'active' });
  if (activePlan) {
    throw requestError(409, 'An active preparation plan already exists. Regenerate it instead.');
  }
  const document = await createPlanDraft(userId, preferences);
  return persistPlanVersion(userId, document);
};

export const savePreparationPreferences = async (
  userId,
  planIdValue,
  input,
  { planModel = UserPreparationPlan } = {}
) => {
  const planId = requireObjectId(planIdValue, 'plan id');
  const preferences = normalizePlanPreferences(input);
  await resolveCompanyBySlug(preferences.companySlug);
  const plan = await planModel.findOneAndUpdate(
    { _id: planId, userId, status: 'active' },
    {
      $set: {
        savedPreferences: preferences,
        selectedTechnologies: preferences.selectedTechnologies,
      },
    },
    { returnDocument: 'after', runValidators: true }
  );
  if (!plan) throw requestError(404, 'Active preparation plan not found.');
  return getPlanForUser(planId, userId, planModel);
};

export const mergeCompletedTopics = (plan) => {
  const completed = new Map();
  for (const item of plan.completedTopics || []) {
    const key = `${String(item.technology).toLocaleLowerCase('en-US')}:${String(item.topic).toLocaleLowerCase('en-US')}`;
    completed.set(key, {
      technology: item.technology,
      topic: item.topic,
    });
  }
  for (const task of plan.dailyTasks || []) {
    if (task.status !== 'completed' || !task.technology) continue;
    for (const topic of task.topics || []) {
      const key = `${task.technology.toLocaleLowerCase('en-US')}:${topic.toLocaleLowerCase('en-US')}`;
      if (!completed.has(key)) {
        completed.set(key, {
          technology: task.technology,
          topic,
        });
      }
    }
  }
  return completed;
};

export const preserveRoadmapProgress = (draft, current) => {
  const oldTasks = current.dailyTasks || [];
  const tasks = draft.dailyTasks.map((task) => {
    const previousTask = oldTasks.find(
      (item) =>
        ['completed', 'in_progress'].includes(item.status) &&
        item.technology?.toLocaleLowerCase('en-US') === task.technology.toLocaleLowerCase('en-US') &&
        JSON.stringify((item.topics || []).map((topic) => topic.toLocaleLowerCase('en-US')).sort()) ===
          JSON.stringify(task.topics.map((topic) => topic.toLocaleLowerCase('en-US')).sort())
    );
    return {
      ...task,
      ...(previousTask?._id ? { _id: previousTask._id } : {}),
      status: previousTask?.status || 'pending',
      startedAt: previousTask?.startedAt || null,
      completedAt: previousTask?.completedAt || null,
    };
  });
  return tasks;
};

export const regeneratePreparationPlan = async (userId, planIdValue, input = {}) => {
  const planId = requireObjectId(planIdValue, 'plan id');
  const current = await UserPreparationPlan.findOne({ _id: planId, userId })
    .populate({ path: 'companyId', select: 'name slug' })
    .lean();
  if (!current) throw requestError(404, 'Preparation plan not found.');
  if (current.status !== 'active') {
    throw requestError(409, 'Only the current active plan can be regenerated.');
  }
  let companySlug = current.companyId?.slug;
  if (!companySlug) {
    const company = await Company.findOne({ name: current.companyName, isActive: true })
      .select('slug')
      .lean();
    companySlug = company?.slug;
  }
  const savedPreferences = current.savedPreferences || savedPreferencesFor(current, companySlug);
  const preferences = normalizePlanPreferences(input, {
    ...savedPreferences,
    companySlug,
    selectedTechnologies:
      savedPreferences.selectedTechnologies || current.selectedTechnologies || [],
  });
  const company = await resolveCompanyBySlug(preferences.companySlug);
  const draft = await generateRoadmapDraft({ company, preferences });
  const document = buildPlanDocument(userId, company, preferences, draft);
  try {
    await document.validate();
  } catch {
    const error = requestError(502, 'The generated preparation plan failed validation and was not saved.');
    error.failureStage = 'mongoose_validation';
    throw error;
  }

  const completedTopics = mergeCompletedTopics(current);
  const dailyTasks = preserveRoadmapProgress(draft, current);
  const completedTopicList = [...completedTopics.values()];
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const latest = await UserPreparationPlan.findOne({
        _id: planId,
        userId,
        status: 'active',
      })
        .session(session)
        .lean();
      if (!latest) throw requestError(404, 'Active preparation plan not found.');
      if (
        String(latest.updatedAt || '') !== String(current.updatedAt || '') ||
        latest.planVersion !== current.planVersion
      ) {
        throw requestError(409, 'The plan changed while it was being regenerated. Reload and try again.');
      }

      const updated = await UserPreparationPlan.findOneAndUpdate(
        { _id: planId, userId, status: 'active' },
        {
          $set: {
            title: draft.title,
            companyId: company._id,
            companyName: company.name,
            jobRole: preferences.jobRole,
            currentSkillLevel: preferences.currentSkillLevel,
            preparationDurationDays: preferences.preparationDurationDays,
            scheduleUnit: preferences.preparationDurationDays >= 30 ? 'weekly' : 'daily',
            dailyStudyHours: preferences.dailyStudyHours,
            preferredProgrammingLanguage: preferences.preferredProgrammingLanguage,
            selectedTechnologies: preferences.selectedTechnologies,
            savedPreferences: preferences,
            roadmap: draft.roadmap,
            importantTopics: draft.importantTopics,
            finalAssessmentCriteria: [],
            technologyRoadmap: draft.technologyRoadmap,
            dailyTasks,
            completedTopics: completedTopicList,
            generatedAt: new Date(),
          },
          $inc: { planVersion: 1 },
        },
        { session, returnDocument: 'after', runValidators: true }
      );
      if (!updated) throw requestError(409, 'The active plan changed. Reload it before regenerating.');
    });
  } catch (error) {
    if (!error.statusCode || error.statusCode >= 500) {
      error.failureStage =
        error instanceof mongoose.Error.ValidationError
          ? 'mongoose_validation'
          : 'mongodb_persistence';
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return getPlanForUser(planId, userId);
};

export const getPreparationTasks = async (userId, planIdValue, dayValue) => {
  const plan = await getPlanForUser(planIdValue, userId);
  if (dayValue === undefined) return plan.dailyTasks;
  if (typeof dayValue !== 'string' || !/^[1-9]\d*$/.test(dayValue)) {
    throw requestError(400, 'Day must be a positive integer.');
  }
  const day = Number(dayValue);
  if (day > plan.preparationDurationDays) {
    throw requestError(400, 'Day is outside this preparation plan.');
  }
  return plan.dailyTasks.filter((task) => task.day === day);
};

export const getPreparationTask = async (userId, planIdValue, taskIdValue) => {
  const taskId = requireObjectId(taskIdValue, 'task id');
  const plan = await getPlanForUser(planIdValue, userId);
  const task = plan.dailyTasks.find((item) => String(item._id) === String(taskId));
  if (!task) throw requestError(404, 'Preparation task not found.');
  const attempts = await PreparationPracticeAttempt.find({
    userId,
    planId: plan._id,
    taskId,
  })
    .select('questionId result durationSeconds attemptedAt')
    .sort({ attemptedAt: 1 })
    .lean();
  return { plan: planSummary(plan), task, attempts };
};

export const updatePreparationTask = async (
  userId,
  planIdValue,
  taskIdValue,
  status,
  { planModel = UserPreparationPlan } = {}
) => {
  if (!['in_progress', 'completed'].includes(status)) {
    throw requestError(400, 'Task status must be in progress or completed.');
  }
  const planId = requireObjectId(planIdValue, 'plan id');
  const taskId = requireObjectId(taskIdValue, 'task id');
  const plan = await planModel.findOne({ _id: planId, userId });
  if (!plan) throw requestError(404, 'Preparation plan not found.');
  if (plan.status !== 'active') {
    throw requestError(409, 'Tasks can only be updated on the active preparation plan.');
  }
  const task = plan.dailyTasks.id(taskId);
  if (!task) throw requestError(404, 'Preparation task not found.');
  if (task.status === 'completed') {
    return getPreparationTask(userId, planId, taskId);
  }

  if (status === 'in_progress' && task.status === 'in_progress') {
    return getPreparationTask(userId, planId, taskId);
  }

  const timestamp = new Date();
  const update = {
    $set: {
      'dailyTasks.$.status': status,
      ...(status === 'in_progress' && !task.startedAt
        ? { 'dailyTasks.$.startedAt': timestamp }
        : {}),
      ...(status === 'completed'
        ? {
            'dailyTasks.$.startedAt': task.startedAt || timestamp,
            'dailyTasks.$.completedAt': timestamp,
          }
        : {}),
    },
  };
  if (status === 'completed' && task.technology && task.topics?.length) {
    update.$addToSet = {
      completedTopics: {
        $each: task.topics.map((topic) => ({
          technology: task.technology,
          topic,
        })),
      },
    };
  }
  const updated = await planModel.findOneAndUpdate(
    {
      _id: planId,
      userId,
      status: 'active',
      dailyTasks: { $elemMatch: { _id: taskId, status: task.status } },
    },
    update,
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) {
    const latest = await getPreparationTask(userId, planId, taskId);
    if (latest.task.status === status || latest.task.status === 'completed') return latest;
    throw requestError(409, 'The task could not be updated. Reload the plan and try again.');
  }
  return getPreparationTask(userId, planId, taskId);
};

export const completePreparationTask = (userId, planIdValue, taskIdValue, options) =>
  updatePreparationTask(userId, planIdValue, taskIdValue, 'completed', options);

const validateAttemptBody = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw requestError(400, 'A JSON object is required.');
  }
  const allowedFields = new Set([
    'attemptId',
    'result',
    'durationSeconds',
    'planId',
    'taskId',
  ]);
  const unexpected = Object.keys(body).find((key) => !allowedFields.has(key));
  if (unexpected) throw requestError(400, `Unsupported field: ${unexpected}.`);
  if (
    typeof body.attemptId !== 'string' ||
    !/^[A-Za-z0-9._:-]{8,64}$/.test(body.attemptId)
  ) {
    throw requestError(400, 'A valid practice attempt identifier is required.');
  }
  if (!['correct', 'incorrect'].includes(body.result)) {
    throw requestError(400, 'Practice result must be correct or incorrect.');
  }
  if (
    !Number.isInteger(body.durationSeconds) ||
    body.durationSeconds < 1 ||
    body.durationSeconds > 14400
  ) {
    throw requestError(400, 'Practice time must be a whole number between 1 second and 4 hours.');
  }
  if (Boolean(body.planId) !== Boolean(body.taskId)) {
    throw requestError(400, 'Provide both plan and task references, or neither.');
  }
  return body;
};

const sameAttempt = (existing, expected) =>
  String(existing.questionId) === String(expected.questionId) &&
  existing.result === expected.result &&
  existing.durationSeconds === expected.durationSeconds &&
  String(existing.planId || '') === String(expected.planId || '') &&
  String(existing.taskId || '') === String(expected.taskId || '');

export const recordPracticeAttempt = async (
  userId,
  questionIdValue,
  body,
  {
    planModel = UserPreparationPlan,
    questionModel = InterviewQuestion,
    attemptModel = PreparationPracticeAttempt,
    bookmarkModel = BookmarkedQuestion,
  } = {}
) => {
  const questionId = requireObjectId(questionIdValue, 'question id');
  const attempt = validateAttemptBody(body);
  const question = await questionModel.findOne({
    _id: questionId,
    ...createPublishedQuestionFilter(),
  })
    .select('_id category')
    .populate({
      path: 'companyId',
      match: { isActive: true },
      select: '_id',
    })
    .lean();
  if (!question || !question.companyId) throw requestError(404, 'Question not found.');

  const planId = attempt.planId ? requireObjectId(attempt.planId, 'plan id') : null;
  const taskId = attempt.taskId ? requireObjectId(attempt.taskId, 'task id') : null;
  const expected = {
    userId,
    questionId,
    planId,
    taskId,
    attemptId: attempt.attemptId,
    category: question.category,
    result: attempt.result,
    durationSeconds: attempt.durationSeconds,
    gradingMethod: 'self_assessed',
    attemptedAt: new Date(),
  };
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const existing = await attemptModel.findOne({
        userId,
        attemptId: attempt.attemptId,
      })
        .session(session)
        .lean();
      if (existing) {
        if (!sameAttempt(existing, expected)) {
          throw requestError(409, 'This attempt identifier was already used for a different result.');
        }
        result = { attempt: existing, duplicate: true };
        return;
      }

      if (planId) {
        const plan = await planModel.findOne({
          _id: planId,
          userId,
          status: 'active',
        })
          .session(session);
        if (!plan) throw requestError(404, 'Active preparation plan not found.');
        const task = plan.dailyTasks.id(taskId);
        if (!task) throw requestError(404, 'Preparation task not found.');
        if (!(task.questionIds || []).some((id) => String(id) === String(questionId))) {
          throw requestError(400, 'This question is not linked to the selected task.');
        }
        if (task.status === 'completed') {
          throw requestError(409, 'This preparation task is already complete.');
        }
      }

      const [savedAttempt] = await attemptModel.create([expected], { session });
      await bookmarkModel.findOneAndUpdate(
        { userId, questionId },
        {
          $set: { practicedAt: expected.attemptedAt },
          $setOnInsert: { isBookmarked: false },
        },
        {
          upsert: true,
          returnDocument: 'after',
          runValidators: true,
          session,
        }
      );
      result = { attempt: savedAttempt.toObject(), duplicate: false };
    });
  } catch (error) {
    if (error.code === 11000) {
      const existing = await attemptModel.findOne({
        userId,
        attemptId: attempt.attemptId,
      }).lean();
      if (existing && sameAttempt(existing, expected)) {
        result = { attempt: existing, duplicate: true };
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  } finally {
    await session.endSession();
  }

  return {
    attempt: result.attempt,
    duplicate: result.duplicate,
    practiceRecorded: true,
    gradingMethod: 'self_assessed',
  };
};
