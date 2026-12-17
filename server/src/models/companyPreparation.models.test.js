import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import BookmarkedQuestion from './BookmarkedQuestion.model.js';
import Company from './Company.model.js';
import InterviewQuestion from './InterviewQuestion.model.js';
import UserPreparationPlan from './UserPreparationPlan.model.js';
import UserSubmittedInterviewExperience from './UserSubmittedInterviewExperience.model.js';
import {
  COMPANY_METADATA,
  initializeCompanyMetadata,
} from '../seeds/companyMetadata.js';

const objectId = () => new mongoose.Types.ObjectId();

test('company metadata upserts are idempotent and do not seed questions', async () => {
  const companies = new Map();
  let indexCalls = 0;
  const fakeCompanyModel = {
    async createIndexes() {
      indexCalls += 1;
    },
    async bulkWrite(operations) {
      for (const operation of operations) {
        const { filter, update } = operation.updateOne;
        const existing = companies.get(filter.slug);
        companies.set(filter.slug, {
          ...(existing || update.$setOnInsert),
          ...update.$set,
        });
      }
      return { matchedCount: 0, upsertedCount: operations.length };
    },
  };

  await initializeCompanyMetadata(fakeCompanyModel);
  companies.get('google').isActive = false;
  await initializeCompanyMetadata(fakeCompanyModel);

  assert.equal(companies.size, 6);
  assert.equal(indexCalls, 2);
  assert.deepEqual(
    [...companies.values()].map(({ name }) => name).sort(),
    ['Accenture', 'Amazon', 'Google', 'Infosys', 'Microsoft', 'TCS']
  );
  assert.equal(COMPANY_METADATA.some((company) => 'questions' in company), false);
  assert.deepEqual(companies.get('tcs').aliases, ['Tata Consultancy Services']);
  assert.equal(companies.get('google').isActive, false);
});

test('company and question schemas validate categories and provenance before publication', async () => {
  const company = new Company({ slug: 'test-company', name: 'Test Company' });
  await company.validate();
  assert.equal(company.isActive, true);
  assert.ok(Company.schema.path('createdAt'));
  assert.ok(Company.schema.path('updatedAt'));

  const invalidCompany = new Company({ slug: 'Not A Slug', name: 'Invalid' });
  await assert.rejects(invalidCompany.validate(), mongoose.Error.ValidationError);

  const question = new InterviewQuestion({
    companyId: objectId(),
    title: 'Explain a hash map collision.',
    jobRole: 'Software Engineer',
    interviewRound: 'technical',
    category: 'data_structures_algorithms',
    difficulty: 'medium',
    provenance: 'verified_candidate_report',
    verificationStatus: 'pending',
    publicationStatus: 'published',
  });
  await assert.rejects(question.validate(), mongoose.Error.ValidationError);

  question.verificationStatus = 'verified';
  question.sourceReference = 'Candidate experience record';
  await question.validate();

  const aiQuestion = new InterviewQuestion({
    companyId: objectId(),
    title: 'Practice a binary search implementation.',
    jobRole: 'Software Engineer',
    interviewRound: 'technical',
    category: 'programming_coding',
    difficulty: 'easy',
    provenance: 'ai_generated_practice',
    verificationStatus: 'verified',
  });
  await assert.rejects(aiQuestion.validate(), mongoose.Error.ValidationError);

  const invalidCategory = new InterviewQuestion({
    companyId: objectId(),
    title: 'Explain a database index.',
    jobRole: 'Software Engineer',
    interviewRound: 'technical',
    category: 'made_up_category',
    difficulty: 'medium',
    provenance: 'curated_practice',
  });
  await assert.rejects(invalidCategory.validate(), mongoose.Error.ValidationError);
});

test('bookmark and user-submission schemas enforce ownership and duplicate indexes', async () => {
  const bookmarkIndexes = BookmarkedQuestion.schema.indexes();
  assert.ok(
    bookmarkIndexes.some(
      ([keys, options]) =>
        keys.userId === 1 && keys.questionId === 1 && options.unique === true
    )
  );

  const bookmark = new BookmarkedQuestion({ questionId: objectId() });
  await assert.rejects(bookmark.validate(), mongoose.Error.ValidationError);

  const experienceIndexes = UserSubmittedInterviewExperience.schema.indexes();
  assert.ok(
    experienceIndexes.some(
      ([keys, options]) =>
        keys.userId === 1 &&
        keys.submissionFingerprint === 1 &&
        options.unique === true
    )
  );

  const experienceData = {
    userId: objectId(),
    companyName: ' Example Company ',
    jobRole: 'Software Engineer',
    interviewRound: 'technical',
    experienceText: 'I completed two technical interviews with coding and design questions.',
  };
  const firstExperience = new UserSubmittedInterviewExperience(experienceData);
  const duplicateExperience = new UserSubmittedInterviewExperience({
    ...experienceData,
    companyName: 'example company',
    experienceText:
      'I completed two technical interviews with coding   and design questions.',
  });
  await firstExperience.validate();
  await duplicateExperience.validate();
  assert.equal(
    firstExperience.submissionFingerprint,
    duplicateExperience.submissionFingerprint
  );
  assert.equal(firstExperience.moderationStatus, 'pending');
  assert.equal(firstExperience.interviewDate, null);
});

test('preparation plans embed and validate daily tasks and completion timestamps', async () => {
  const plan = new UserPreparationPlan({
    userId: objectId(),
    companyName: 'Google',
    jobRole: 'Software Engineer',
    currentSkillLevel: 'intermediate',
    preparationDurationDays: 7,
    dailyStudyHours: 2,
    preferredProgrammingLanguage: 'JavaScript',
    roadmap: 'Review core topics and practice each day.',
    dailyTasks: [
      {
        day: 1,
        title: 'Review arrays',
        description: 'Study array traversal and solve one practice problem.',
        taskType: 'coding_practice',
        category: 'data_structures_algorithms',
        estimatedHours: 1,
        status: 'completed',
      },
    ],
  });

  await plan.validate();
  assert.equal(plan.dailyTasks.length, 1);
  assert.ok(plan.dailyTasks[0]._id);
  assert.ok(plan.dailyTasks[0].completedAt instanceof Date);
  assert.equal(plan.dailyTasks[0].practiceQuestions.length, 0);

  const invalidPlan = new UserPreparationPlan({
    userId: objectId(),
    companyName: 'Google',
    jobRole: 'Software Engineer',
    currentSkillLevel: 'intermediate',
    preparationDurationDays: 7,
    dailyStudyHours: 1,
    preferredProgrammingLanguage: 'JavaScript',
    roadmap: 'Review core topics and practice each day.',
    dailyTasks: [
      {
        day: 8,
        title: 'Review arrays',
        description: 'Study array traversal and solve one practice problem.',
        taskType: 'coding_practice',
        estimatedHours: 1.5,
      },
    ],
  });
  await assert.rejects(invalidPlan.validate(), mongoose.Error.ValidationError);

  const missingUserPlan = new UserPreparationPlan({
    companyName: 'Google',
    jobRole: 'Software Engineer',
    currentSkillLevel: 'beginner',
    preparationDurationDays: 7,
    dailyStudyHours: 1,
    preferredProgrammingLanguage: 'Python',
    roadmap: 'A short roadmap.',
    dailyTasks: [
      {
        day: 1,
        title: 'Review arrays',
        description: 'Study array traversal and solve one practice problem.',
        taskType: 'coding_practice',
        estimatedHours: 1,
      },
    ],
  });
  await assert.rejects(missingUserPlan.validate(), mongoose.Error.ValidationError);
});
