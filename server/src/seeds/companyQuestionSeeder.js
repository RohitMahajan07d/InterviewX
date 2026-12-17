import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import Company from '../models/Company.model.js';
import InterviewQuestion from '../models/InterviewQuestion.model.js';
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_ROUNDS,
  QUESTION_CATEGORIES,
} from '../constants/companyPreparation.js';
import { COMPANY_QUESTION_DATA } from './companyQuestionData.js';

const REQUIRED_COMPANIES = [
  'google',
  'amazon',
  'microsoft',
  'tcs',
  'infosys',
  'accenture',
];

const EXPECTED_CATEGORY_COUNTS = {
  data_structures_algorithms: 30,
  programming_coding: 20,
  dbms: 15,
  operating_systems: 15,
  computer_networks: 10,
  object_oriented_programming: 15,
  sql: 15,
  aptitude_logical_reasoning: 15,
  hr_behavioral: 15,
};

const ALLOWED_ROLES = new Set([
  'Software Developer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Python Developer',
  'Java Developer',
  'Data Analyst',
]);

const QUESTION_FIELDS = [
  'companyId',
  'createdBy',
  'sourceExperienceId',
  'title',
  'description',
  'jobRole',
  'interviewRound',
  'category',
  'difficulty',
  'reportedAt',
  'sourceReference',
  'provenance',
  'verificationStatus',
  'publicationStatus',
  'answer',
  'explanation',
  'concepts',
];

const ALLOWED_DATA_FIELDS = new Set([
  'companySlug',
  'title',
  'description',
  'answer',
  'explanation',
  'jobRole',
  'interviewRound',
  'difficulty',
  'category',
  'concepts',
]);

const normalizeTitle = (title) => title.trim().toLocaleLowerCase('en-US');
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getCuratedQuestionId = ({ companySlug, category, title }) => {
  const fingerprint = `${companySlug}\u0000${category}\u0000${normalizeTitle(title)}`;
  const digest = createHash('sha256').update(fingerprint).digest('hex');
  return new mongoose.Types.ObjectId(digest.slice(0, 24));
};

const validateSeedCounts = (records) => {
  if (!Array.isArray(records) || records.length !== 150) {
    throw new Error(`Expected exactly 150 curated questions; received ${records?.length ?? 0}.`);
  }

  const categoryCounts = new Map();
  const companyCounts = new Map(REQUIRED_COMPANIES.map((slug) => [slug, 0]));
  const roleCounts = new Map();
  const titleFingerprints = new Set();

  for (const [index, record] of records.entries()) {
    const position = index + 1;
    const unsupportedField = Object.keys(record).find((field) => !ALLOWED_DATA_FIELDS.has(field));
    if (unsupportedField) {
      throw new Error(`Question ${position} contains unsupported field ${unsupportedField}.`);
    }
    if (!REQUIRED_COMPANIES.includes(record.companySlug)) {
      throw new Error(`Question ${position} has an unsupported company slug.`);
    }
    if (!Object.hasOwn(EXPECTED_CATEGORY_COUNTS, record.category)) {
      throw new Error(`Question ${position} has an unsupported seed category.`);
    }
    if (!ALLOWED_ROLES.has(record.jobRole)) {
      throw new Error(`Question ${position} has an unsupported job role.`);
    }
    if (!INTERVIEW_ROUNDS.includes(record.interviewRound)) {
      throw new Error(`Question ${position} has an unsupported interview round.`);
    }
    if (!DIFFICULTY_LEVELS.includes(record.difficulty)) {
      throw new Error(`Question ${position} has an unsupported difficulty.`);
    }

    for (const field of ['title', 'description', 'answer', 'explanation']) {
      if (typeof record[field] !== 'string' || record[field].trim().length === 0) {
        throw new Error(`Question ${position} is missing ${field}.`);
      }
    }
    if (record.description.trim().length < 30 || record.answer.trim().length < 10 ||
        record.explanation.trim().length < 30) {
      throw new Error(`Question ${position} needs a more complete description, answer, or explanation.`);
    }
    if (
      !Array.isArray(record.concepts) ||
      record.concepts.length === 0 ||
      record.concepts.some(
        (concept) =>
          typeof concept !== 'string' ||
          concept.trim().length === 0 ||
          concept.trim().length > 120
      )
    ) {
      throw new Error(`Question ${position} must include relevant concepts.`);
    }
    if ('reportedAt' in record || 'sourceReference' in record) {
      throw new Error(`Curated question ${position} must not claim a report date or source.`);
    }

    const normalizedTitle = normalizeTitle(record.title);
    if (titleFingerprints.has(normalizedTitle)) {
      throw new Error(`Duplicate curated question title: ${record.title}`);
    }
    titleFingerprints.add(normalizedTitle);
    categoryCounts.set(record.category, (categoryCounts.get(record.category) || 0) + 1);
    companyCounts.set(record.companySlug, companyCounts.get(record.companySlug) + 1);
    roleCounts.set(record.jobRole, (roleCounts.get(record.jobRole) || 0) + 1);
  }

  for (const [category, expected] of Object.entries(EXPECTED_CATEGORY_COUNTS)) {
    const actual = categoryCounts.get(category) || 0;
    if (actual !== expected) {
      throw new Error(`Expected ${expected} questions in ${category}; received ${actual}.`);
    }
  }
  for (const [slug, count] of companyCounts) {
    if (count !== 25) {
      throw new Error(`Expected 25 questions for ${slug}; received ${count}.`);
    }
  }
  const missingRoles = [...ALLOWED_ROLES].filter((role) => !roleCounts.has(role));
  if (missingRoles.length) {
    throw new Error(`The curated collection does not cover roles: ${missingRoles.join(', ')}.`);
  }

  const extraCategories = [...categoryCounts.keys()].filter(
    (category) => !Object.hasOwn(EXPECTED_CATEGORY_COUNTS, category)
  );
  if (extraCategories.length || Object.keys(EXPECTED_CATEGORY_COUNTS).some(
    (category) => !QUESTION_CATEGORIES.includes(category)
  )) {
    throw new Error('The seed distribution contains a category not supported by the question schema.');
  }

  return { categoryCounts, companyCounts };
};

const prepareQuestion = (record, company) => ({
  _id: getCuratedQuestionId(record),
  companyId: company._id,
  createdBy: null,
  sourceExperienceId: null,
  title: record.title.trim(),
  description: record.description.trim(),
  jobRole: record.jobRole,
  interviewRound: record.interviewRound,
  category: record.category,
  difficulty: record.difficulty,
  reportedAt: null,
  sourceReference: '',
  provenance: 'curated_practice',
  verificationStatus: 'not_applicable',
  publicationStatus: 'published',
  answer: record.answer.trim(),
  explanation: record.explanation.trim(),
  concepts: record.concepts.map((concept) => concept.trim()),
});

const comparableValue = (value) => {
  if (value instanceof mongoose.Types.ObjectId) return value.toString();
  if (Array.isArray(value)) return value.map(comparableValue);
  if (value instanceof Date) return value.toISOString();
  if (value === null || value === undefined) return null;
  return value;
};

const hasQuestionChanges = (existing, incoming) =>
  QUESTION_FIELDS.some(
    (field) =>
      JSON.stringify(comparableValue(existing[field])) !==
      JSON.stringify(comparableValue(incoming[field]))
  );

export const seedCompanyQuestions = async ({
  companyModel = Company,
  questionModel = InterviewQuestion,
  questionData = COMPANY_QUESTION_DATA,
  dryRun = false,
} = {}) => {
  const { categoryCounts, companyCounts } = validateSeedCounts(questionData);
  const companies = await companyModel
    .find({ slug: { $in: REQUIRED_COMPANIES }, isActive: true })
    .select('slug name')
    .lean();
  const companiesBySlug = new Map(companies.map((company) => [company.slug, company]));
  const missingCompanies = REQUIRED_COMPANIES.filter((slug) => !companiesBySlug.has(slug));
  if (missingCompanies.length) {
    throw new Error(`Canonical active companies are missing: ${missingCompanies.join(', ')}.`);
  }

  const documents = await Promise.all(questionData.map(async (record) => {
    const company = companiesBySlug.get(record.companySlug);
    const document = prepareQuestion(record, company);
    try {
      await new questionModel(document).validate();
    } catch (error) {
      throw new Error(`Question "${record.title}" failed schema validation: ${error.message}`);
    }
    return document;
  }));

  const counts = { inserted: 0, skipped: 0, updated: 0, wouldInsert: 0, wouldUpdate: 0 };
  for (const document of documents) {
    const existingSeed = await questionModel.findById(document._id).lean();
    if (existingSeed) {
      if (
        existingSeed.provenance !== 'curated_practice' ||
        String(existingSeed.companyId) !== String(document.companyId)
      ) {
        counts.skipped += 1;
        continue;
      }
      if (!hasQuestionChanges(existingSeed, document)) {
        counts.skipped += 1;
        continue;
      }
      if (dryRun) {
        counts.wouldUpdate += 1;
        continue;
      }
      const update = await questionModel.updateOne(
        { _id: document._id, provenance: 'curated_practice' },
        { $set: Object.fromEntries(QUESTION_FIELDS.filter((field) => field !== '_id').map((field) => [field, document[field]])) },
        { runValidators: true }
      );
      if (update.matchedCount !== 1) {
        throw new Error(`Seed-owned curated question changed during update: ${document.title}`);
      }
      counts.updated += 1;
      continue;
    }

    const duplicate = await questionModel
      .findOne({
        companyId: document.companyId,
        title: { $regex: `^${escapeRegex(document.title)}$`, $options: 'i' },
      })
      .select('_id provenance')
      .lean();
    if (duplicate) {
      counts.skipped += 1;
      continue;
    }

    if (dryRun) {
      counts.wouldInsert += 1;
      continue;
    }
    try {
      await questionModel.create(document);
      counts.inserted += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
      const duplicateId = await questionModel.findById(document._id).lean();
      if (!duplicateId) throw error;
      counts.skipped += 1;
    }
  }

  return {
    ...counts,
    categoryCounts: Object.fromEntries(categoryCounts),
    companyCounts: Object.fromEntries(companyCounts),
    dryRun,
  };
};

export { EXPECTED_CATEGORY_COUNTS, REQUIRED_COMPANIES };
