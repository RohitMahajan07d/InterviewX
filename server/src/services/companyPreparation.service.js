import mongoose from 'mongoose';
import BookmarkedQuestion from '../models/BookmarkedQuestion.model.js';
import Company from '../models/Company.model.js';
import InterviewQuestion from '../models/InterviewQuestion.model.js';
import UserSubmittedInterviewExperience from '../models/UserSubmittedInterviewExperience.model.js';
import {
  createPublishedQuestionFilter,
  DIFFICULTY_LEVELS,
  INTERVIEW_ROUNDS,
  QUESTION_CATEGORIES,
} from '../constants/companyPreparation.js';

const questionProvenance = [
  'verified_candidate_report',
  'curated_practice',
  'ai_generated_practice',
];

const MAX_PAGE_SIZE = 50;
const MAX_PAGE = 100000;
const MAX_SEARCH_LENGTH = 100;

const questionSummaryFields =
  'companyId title description jobRole interviewRound category difficulty reportedAt sourceReference provenance verificationStatus publicationStatus createdAt';
const questionDetailFields = `${questionSummaryFields} answer explanation concepts`;
const bookmarkFields = '_id questionId isBookmarked practicedAt createdAt updatedAt';

class RequestError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

const badRequest = (message) => {
  throw new RequestError(400, message);
};

const notFound = (message) => {
  throw new RequestError(404, message);
};

const conflict = (message) => {
  throw new RequestError(409, message);
};

const requireObjectId = (value, label = 'id') => {
  if (!mongoose.isObjectIdOrHexString(value)) {
    badRequest(`Invalid ${label}.`);
  }
  return new mongoose.Types.ObjectId(value);
};

const requireSlug = (value) => {
  if (typeof value !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    badRequest('Invalid company slug.');
  }
  return value;
};

const queryString = (value, label, maxLength) => {
  if (value === undefined) return '';
  if (typeof value !== 'string') badRequest(`Invalid ${label}.`);
  const normalized = value.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (normalized.length > maxLength) badRequest(`${label} is too long.`);
  return normalized;
};

const enumQueryValue = (value, label, allowedValues) => {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    badRequest(`Invalid ${label}.`);
  }
  return value;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePositiveInteger = (value, label, defaultValue, maximum) => {
  if (value === undefined) return defaultValue;
  if (
    typeof value !== 'string' ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) > maximum
  ) {
    badRequest(`Invalid ${label}.`);
  }
  return Number(value);
};

const validateQueryKeys = (query, allowedKeys) => {
  const unexpectedKey = Object.keys(query).find((key) => !allowedKeys.has(key));
  if (unexpectedKey) badRequest(`Unsupported query parameter: ${unexpectedKey}.`);
};

const getActiveCompanyBySlug = async (slugValue) => {
  const slug = requireSlug(slugValue);
  const company = await Company.findOne({ slug, isActive: true })
    .select('name slug aliases')
    .lean();
  if (!company) notFound('Company not found.');
  return company;
};

const getPublishedQuestion = async (questionIdValue, fields = questionDetailFields) => {
  const questionId = requireObjectId(questionIdValue, 'question id');
  const question = await InterviewQuestion.findOne({
    _id: questionId,
    ...createPublishedQuestionFilter(),
  })
    .select(fields)
    .populate({
      path: 'companyId',
      match: { isActive: true },
      select: 'name slug aliases',
    })
    .lean();

  if (!question || !question.companyId) notFound('Question not found.');
  return question;
};

const bookmarkResponse = (bookmark) => ({
  _id: bookmark._id,
  questionId: bookmark.questionId,
  isBookmarked: bookmark.isBookmarked,
  practicedAt: bookmark.practicedAt,
  createdAt: bookmark.createdAt,
  updatedAt: bookmark.updatedAt,
});

const assertQuestionSearch = (search) => {
  const normalized = queryString(search, 'search', MAX_SEARCH_LENGTH);
  if (!normalized) return undefined;
  const safePattern = escapeRegex(normalized);
  return {
    $or: [
      { title: { $regex: safePattern, $options: 'i' } },
      { description: { $regex: safePattern, $options: 'i' } },
    ],
  };
};

const parseQuestionListOptions = (query) => {
  validateQueryKeys(
    query,
    new Set([
      'search',
      'role',
      'category',
      'round',
      'difficulty',
      'provenance',
      'page',
      'limit',
      'sort',
    ])
  );

  const searchFilter = assertQuestionSearch(query.search);
  const role = queryString(query.role, 'role', 160);
  const page = parsePositiveInteger(query.page, 'page', 1, MAX_PAGE);
  const limit = parsePositiveInteger(query.limit, 'limit', 20, MAX_PAGE_SIZE);
  const sortValue = enumQueryValue(query.sort, 'sort', [
    'newest',
    'oldest',
    'title_asc',
    'title_desc',
    'difficulty_asc',
    'difficulty_desc',
  ]) || 'newest';

  const filter = createPublishedQuestionFilter();
  if (searchFilter) filter.$and = [searchFilter];
  if (role) filter.jobRole = { $regex: `^${escapeRegex(role)}$`, $options: 'i' };

  const category = enumQueryValue(query.category, 'category', QUESTION_CATEGORIES);
  const round = enumQueryValue(query.round, 'round', INTERVIEW_ROUNDS);
  const difficulty = enumQueryValue(query.difficulty, 'difficulty', DIFFICULTY_LEVELS);
  const provenance = enumQueryValue(query.provenance, 'provenance', questionProvenance);
  if (category) filter.category = category;
  if (round) filter.interviewRound = round;
  if (difficulty) filter.difficulty = difficulty;
  if (provenance) filter.provenance = provenance;

  const sortOptions = {
    newest: { createdAt: -1, _id: -1 },
    oldest: { createdAt: 1, _id: 1 },
    title_asc: { title: 1, _id: 1 },
    title_desc: { title: -1, _id: -1 },
    difficulty_asc: { difficulty: 1, _id: 1 },
    difficulty_desc: { difficulty: -1, _id: -1 },
  };

  return { filter, page, limit, sort: sortOptions[sortValue] };
};

const safeOptionalDate = (value) => {
  if (value === undefined || value === null || value === '') return null;
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(
      value
    )
  ) {
    badRequest('Interview date must be a valid ISO date.');
  }
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day
  ) {
    badRequest('Interview date is invalid.');
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    badRequest('Interview date is invalid.');
  }
  return date;
};

const requiredBodyString = (body, key, label, minLength, maxLength) => {
  const value = body[key];
  if (typeof value !== 'string') badRequest(`${label} is required.`);
  const normalized = value.trim();
  if (normalized.length < minLength || normalized.length > maxLength) {
    badRequest(`${label} must be between ${minLength} and ${maxLength} characters.`);
  }
  return normalized;
};

const optionalBodyString = (body, key, label, maxLength) => {
  const value = body[key];
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') badRequest(`Invalid ${label}.`);
  const normalized = value.trim();
  if (normalized.length > maxLength) badRequest(`${label} is too long.`);
  return normalized;
};

export const listActiveCompanies = async () =>
  Company.find({ isActive: true })
    .select('name slug aliases')
    .sort({ name: 1 })
    .lean();

export const getActiveCompany = async (slug) => getActiveCompanyBySlug(slug);

export const listCompanyQuestions = async (slugValue, query = {}) => {
  const { filter, page, limit, sort } = parseQuestionListOptions(query);
  const company = await getActiveCompanyBySlug(slugValue);
  filter.companyId = company._id;

  const [questions, total] = await Promise.all([
    InterviewQuestion.find(filter)
      .select(questionSummaryFields)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    InterviewQuestion.countDocuments(filter),
  ]);

  return {
    company,
    questions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getQuestionDetail = async (questionId) =>
  getPublishedQuestion(questionId);

export const listUserBookmarks = async (userId) => {
  const bookmarks = await BookmarkedQuestion.find({
    userId,
    isBookmarked: true,
  })
    .select(bookmarkFields)
    .sort({ updatedAt: -1 })
    .populate({
      path: 'questionId',
      match: createPublishedQuestionFilter(),
      select: questionSummaryFields,
      populate: {
        path: 'companyId',
        match: { isActive: true },
        select: 'name slug aliases',
      },
    })
    .lean();

  return bookmarks.filter(
    (bookmark) => bookmark.questionId && bookmark.questionId.companyId
  );
};

export const createQuestionBookmark = async (userId, questionIdValue) => {
  await getPublishedQuestion(questionIdValue, 'companyId');
  const questionId = requireObjectId(questionIdValue, 'question id');
  const filter = { userId, questionId };
  const existing = await BookmarkedQuestion.findOne(filter)
    .select(bookmarkFields)
    .lean();

  if (existing?.isBookmarked) {
    return { bookmark: bookmarkResponse(existing), created: false };
  }

  if (existing) {
    await BookmarkedQuestion.updateOne(filter, {
      $set: { isBookmarked: true },
    });
    const bookmark = await BookmarkedQuestion.findOne(filter)
      .select(bookmarkFields)
      .lean();
    return { bookmark: bookmarkResponse(bookmark), created: true };
  }

  try {
    const bookmark = await BookmarkedQuestion.create({
      ...filter,
      isBookmarked: true,
    });
    return { bookmark: bookmarkResponse(bookmark), created: true };
  } catch (error) {
    if (error.code !== 11000) throw error;

    const bookmark = await BookmarkedQuestion.findOne(filter)
      .select(bookmarkFields)
      .lean();
    if (!bookmark) throw error;
    if (!bookmark.isBookmarked) {
      await BookmarkedQuestion.updateOne(filter, {
        $set: { isBookmarked: true },
      });
      bookmark.isBookmarked = true;
    }
    return { bookmark: bookmarkResponse(bookmark), created: false };
  }
};

export const deleteQuestionBookmark = async (userId, questionIdValue) => {
  const questionId = requireObjectId(questionIdValue, 'question id');
  const filter = { userId, questionId, isBookmarked: true };
  const bookmark = await BookmarkedQuestion.findOne(filter).lean();
  if (!bookmark) notFound('Bookmark not found.');

  if (bookmark.practicedAt) {
    await BookmarkedQuestion.updateOne(
      { userId, questionId },
      { $set: { isBookmarked: false } }
    );
  } else {
    await BookmarkedQuestion.deleteOne(filter);
  }
  return { deleted: true };
};

export const markQuestionPracticed = async (userId, questionIdValue) => {
  await getPublishedQuestion(questionIdValue, 'companyId');
  const questionId = requireObjectId(questionIdValue, 'question id');
  const practicedAt = new Date();

  let progress;
  try {
    progress = await BookmarkedQuestion.findOneAndUpdate(
      { userId, questionId },
      {
        $set: { practicedAt },
        $setOnInsert: { isBookmarked: false },
      },
      { new: true, upsert: true, runValidators: true }
    )
      .select('questionId isBookmarked practicedAt')
      .lean();
  } catch (error) {
    if (error.code !== 11000) throw error;
    progress = await BookmarkedQuestion.findOneAndUpdate(
      { userId, questionId },
      { $set: { practicedAt } },
      { new: true, runValidators: true }
    )
      .select('questionId isBookmarked practicedAt')
      .lean();
  }

  return {
    questionId: String(progress.questionId),
    practicedAt: progress.practicedAt,
    isBookmarked: progress.isBookmarked,
    practiceRecorded: true,
    masteryAssessed: false,
  };
};

export const submitInterviewExperience = async (userId, body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    badRequest('A JSON object is required.');
  }

  const allowedFields = new Set([
    'companySlug',
    'companyName',
    'jobRole',
    'interviewRound',
    'category',
    'interviewDate',
    'sourceReference',
    'experienceText',
    'questionsAsked',
  ]);
  const unexpectedField = Object.keys(body).find((key) => !allowedFields.has(key));
  if (unexpectedField) badRequest(`Unsupported field: ${unexpectedField}.`);

  if (body.companySlug !== undefined && typeof body.companySlug !== 'string') {
    badRequest('Invalid company slug.');
  }
  if (body.companyName !== undefined && typeof body.companyName !== 'string') {
    badRequest('Invalid company name.');
  }
  const hasCompanySlug = body.companySlug !== undefined;
  const hasCompanyName = body.companyName !== undefined;
  if (hasCompanySlug === hasCompanyName) {
    badRequest('Provide either a company slug or a custom company name.');
  }

  let companyId = null;
  let companyName;
  if (hasCompanySlug) {
    const company = await getActiveCompanyBySlug(body.companySlug);
    companyId = company._id;
    companyName = company.name;
  } else {
    companyName = requiredBodyString(body, 'companyName', 'Company name', 1, 160);
  }

  const jobRole = requiredBodyString(body, 'jobRole', 'Job role', 2, 160);
  const interviewRound = body.interviewRound;
  if (!INTERVIEW_ROUNDS.includes(interviewRound)) {
    badRequest('Invalid interview round.');
  }

  let category = null;
  if (body.category !== undefined && body.category !== null && body.category !== '') {
    if (!QUESTION_CATEGORIES.includes(body.category)) {
      badRequest('Invalid question category.');
    }
    category = body.category;
  }

  const experienceText = requiredBodyString(
    body,
    'experienceText',
    'Interview experience',
    30,
    20000
  );
  const sourceReference = optionalBodyString(
    body,
    'sourceReference',
    'Source reference',
    2000
  );
  const interviewDate = safeOptionalDate(body.interviewDate);

  let questionsAsked = [];
  if (body.questionsAsked !== undefined) {
    if (
      !Array.isArray(body.questionsAsked) ||
      body.questionsAsked.length > 30 ||
      body.questionsAsked.some(
        (question) =>
          typeof question !== 'string' ||
          question.trim().length < 5 ||
          question.trim().length > 5000
      )
    ) {
      badRequest('Questions asked must be an array of up to 30 valid question strings.');
    }
    questionsAsked = body.questionsAsked.map((question) => question.trim());
  }

  try {
    const experience = await UserSubmittedInterviewExperience.create({
      userId,
      companyId,
      companyName,
      jobRole,
      interviewRound,
      category,
      interviewDate,
      sourceReference,
      experienceText,
      questionsAsked,
      moderationStatus: 'pending',
      reviewedBy: null,
      reviewedAt: null,
      reviewerNotes: '',
    });

    return {
      id: String(experience._id),
      moderationStatus: 'pending',
      message: 'Your interview experience was submitted for moderation.',
    };
  } catch (error) {
    if (error.code === 11000) {
      conflict('You have already submitted this interview experience.');
    }
    if (error instanceof mongoose.Error.ValidationError) {
      badRequest('Interview experience is invalid.');
    }
    throw error;
  }
};
