import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import BookmarkedQuestion from '../models/BookmarkedQuestion.model.js';
import Company from '../models/Company.model.js';
import InterviewQuestion from '../models/InterviewQuestion.model.js';
import User from '../models/User.model.js';
import UserSubmittedInterviewExperience from '../models/UserSubmittedInterviewExperience.model.js';
import { QUESTION_CATEGORIES } from '../constants/companyPreparation.js';
import companyPreparationRoutes from './companyPreparation.routes.js';
import { errorHandler } from '../middleware/error.middleware.js';

const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'company-library-route-test-secret';

after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

const makeQuery = (result) => ({
  select() {
    return this;
  },
  sort() {
    return this;
  },
  skip() {
    return this;
  },
  limit() {
    return this;
  },
  populate() {
    return this;
  },
  lean() {
    return Promise.resolve(result);
  },
});

const makeUser = () => ({
  _id: new mongoose.Types.ObjectId(),
  email: 'library-test@example.invalid',
});

const startApi = async (t, user = makeUser()) => {
  t.mock.method(User, 'findById', () => ({
    select: async () => user,
  }));
  const app = express();
  app.use(express.json());
  app.use('/api', companyPreparationRoutes);
  app.use(errorHandler);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const token = jwt.sign(
    { id: String(user._id), email: user.email },
    process.env.JWT_SECRET
  );
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const request = (path, options = {}) =>
    fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

  return { request, user, baseUrl };
};

const activeCompany = () => ({
  _id: new mongoose.Types.ObjectId(),
  slug: 'google',
  name: 'Google',
  aliases: [],
});

const visibleQuestion = (companyId = activeCompany()._id) => ({
  _id: new mongoose.Types.ObjectId(),
  companyId: { ...activeCompany(), _id: companyId },
  title: 'Explain how a hash map handles collisions.',
  description: 'Describe common collision-resolution approaches.',
  jobRole: 'Software Engineer',
  interviewRound: 'technical',
  category: 'data_structures_algorithms',
  difficulty: 'medium',
  provenance: 'verified_candidate_report',
  verificationStatus: 'verified',
  publicationStatus: 'published',
  answer: 'Separate chaining and open addressing are common approaches.',
  explanation: 'Both approaches resolve multiple keys mapping to one bucket.',
  concepts: ['hashing', 'collision resolution'],
});

const stubVisibleQuestion = (t, question) =>
  t.mock.method(InterviewQuestion, 'findOne', () => makeQuery(question));

test('company listing and detail return active metadata', async (t) => {
  const { request } = await startApi(t);
  const company = activeCompany();
  t.mock.method(Company, 'find', (filter) => {
    assert.deepEqual(filter, { isActive: true });
    return makeQuery([company]);
  });
  t.mock.method(Company, 'findOne', (filter) => {
    assert.deepEqual(filter, { slug: 'google', isActive: true });
    return makeQuery(company);
  });

  const listResponse = await request('/companies');
  assert.equal(listResponse.status, 200);
  const listedCompany = (await listResponse.json()).data[0];
  assert.equal(listedCompany.slug, company.slug);
  assert.equal(listedCompany.name, company.name);
  assert.equal(listedCompany._id, company._id.toString());

  const detailResponse = await request('/companies/google');
  assert.equal(detailResponse.status, 200);
  const companyDetail = (await detailResponse.json()).data;
  assert.equal(companyDetail.slug, company.slug);
  assert.equal(companyDetail.name, company.name);
  assert.equal(companyDetail._id, company._id.toString());
});

test('company question listing applies filters, safe search, sort, and pagination', async (t) => {
  const { request } = await startApi(t);
  const company = activeCompany();
  const question = visibleQuestion(company._id);
  let observedFilter;
  let observedSkip;
  let observedLimit;
  let observedSort;

  t.mock.method(Company, 'findOne', () => makeQuery(company));
  t.mock.method(InterviewQuestion, 'find', (filter) => {
    observedFilter = filter;
    return {
      ...makeQuery([question]),
      skip(value) {
        observedSkip = value;
        return this;
      },
      limit(value) {
        observedLimit = value;
        return this;
      },
      sort(value) {
        observedSort = value;
        return this;
      },
    };
  });
  t.mock.method(InterviewQuestion, 'countDocuments', async () => 1);

  const response = await request(
    '/companies/google/questions?search=hash.map&role=Software%20Engineer&category=data_structures_algorithms&round=technical&difficulty=medium&provenance=verified_candidate_report&page=2&limit=5&sort=oldest'
  );
  assert.equal(response.status, 200);
  const result = (await response.json()).data;
  assert.equal(result.pagination.page, 2);
  assert.equal(result.pagination.limit, 5);
  assert.equal(result.pagination.total, 1);
  assert.equal(result.questions[0].provenance, 'verified_candidate_report');
  assert.equal(observedFilter.publicationStatus, 'published');
  assert.equal(observedFilter.verificationStatus, undefined);
  assert.equal(observedFilter.companyId.toString(), company._id.toString());
  assert.equal(observedFilter.jobRole.$regex, '^Software Engineer$');
  assert.deepEqual(observedFilter.$and[0].$or[0].title.$regex, 'hash\\.map');
  assert.equal(observedFilter.category, 'data_structures_algorithms');
  assert.equal(observedFilter.interviewRound, 'technical');
  assert.equal(observedFilter.difficulty, 'medium');
  assert.equal(observedFilter.provenance, 'verified_candidate_report');
  assert.equal(observedFilter.$or[0].verificationStatus, 'verified');
  assert.equal(observedSkip, 5);
  assert.equal(observedLimit, 5);
  assert.deepEqual(observedSort, { createdAt: 1, _id: 1 });
});

test('company library filter enums compose and support newest-first sorting', async (t) => {
  const { request } = await startApi(t);
  const company = activeCompany();
  let observedFilter;
  let observedSort;

  t.mock.method(Company, 'findOne', () => makeQuery(company));
  t.mock.method(InterviewQuestion, 'find', (filter) => {
    observedFilter = filter;
    return {
      ...makeQuery([]),
      sort(value) {
        observedSort = value;
        return this;
      },
    };
  });
  t.mock.method(InterviewQuestion, 'countDocuments', async () => 0);

  const combinedResponse = await request(
    '/companies/google/questions?search=graph&role=Software%20Developer&category=object_oriented_programming&round=other&sort=newest'
  );
  assert.equal(combinedResponse.status, 200);
  assert.equal(observedFilter.jobRole.$regex, '^Software Developer$');
  assert.equal(observedFilter.category, 'object_oriented_programming');
  assert.equal(observedFilter.interviewRound, 'other');
  assert.equal(observedFilter.$and[0].$or[0].title.$regex, 'graph');
  assert.equal(observedFilter.publicationStatus, 'published');
  assert.deepEqual(observedSort, { createdAt: -1, _id: -1 });

  for (const category of QUESTION_CATEGORIES) {
    const response = await request(
      `/companies/google/questions?category=${category}&round=technical&sort=newest`
    );
    assert.equal(response.status, 200, `category ${category} should be accepted`);
  }

  for (const round of ['online_assessment', 'technical', 'other', 'hr']) {
    const response = await request(
      `/companies/google/questions?category=data_structures_algorithms&round=${round}&sort=oldest`
    );
    assert.equal(response.status, 200, `round ${round} should be accepted`);
  }
});

test('question detail is available only through the published and approved filter', async (t) => {
  const { request } = await startApi(t);
  const question = visibleQuestion();
  let observedFilter;
  t.mock.method(InterviewQuestion, 'findOne', (filter) => {
    observedFilter = filter;
    return makeQuery(question);
  });

  const response = await request(`/questions/${question._id}`);
  assert.equal(response.status, 200);
  const result = (await response.json()).data;
  assert.equal(result.answer, question.answer);
  assert.equal(result.companyId.name, 'Google');
  assert.equal(observedFilter.publicationStatus, 'published');
  assert.equal(observedFilter.$or[0].verificationStatus, 'verified');
});

test('pending questions are not returned to ordinary users', async (t) => {
  const { request } = await startApi(t);
  const company = activeCompany();
  let observedFilter;
  t.mock.method(Company, 'findOne', () => makeQuery(company));
  t.mock.method(InterviewQuestion, 'find', (filter) => {
    observedFilter = filter;
    return makeQuery([]);
  });
  t.mock.method(InterviewQuestion, 'countDocuments', async () => 0);

  const response = await request('/companies/google/questions');
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data.questions, []);
  assert.equal(observedFilter.publicationStatus, 'published');
  assert.equal(observedFilter.$or[0].verificationStatus, 'verified');
  assert.equal(observedFilter.$or[1].verificationStatus.$in.includes('pending'), false);
});

test('bookmarks are user-scoped and duplicate creation is idempotent', async (t) => {
  const { request, user } = await startApi(t);
  const question = visibleQuestion();
  let savedBookmark = null;
  let createCount = 0;
  let observedFilter;
  stubVisibleQuestion(t, question);
  t.mock.method(BookmarkedQuestion, 'findOne', (filter) => {
    observedFilter = filter;
    return makeQuery(savedBookmark);
  });
  t.mock.method(BookmarkedQuestion, 'create', async (data) => {
    createCount += 1;
    savedBookmark = { _id: new mongoose.Types.ObjectId(), ...data };
    return savedBookmark;
  });

  const first = await request(`/questions/${question._id}/bookmark`, {
    method: 'POST',
  });
  assert.equal(first.status, 201);
  const second = await request(`/questions/${question._id}/bookmark`, {
    method: 'POST',
  });
  assert.equal(second.status, 200);
  assert.equal(createCount, 1);
  const secondData = (await second.json()).data;
  assert.equal(Object.hasOwn(secondData, 'userId'), false);
  assert.equal(observedFilter.userId.toString(), user._id.toString());
  assert.equal(observedFilter.questionId.toString(), question._id.toString());
});

test('bookmark listing returns only the authenticated user’s bookmarks', async (t) => {
  const { request, user } = await startApi(t);
  let observedFilter;
  t.mock.method(BookmarkedQuestion, 'find', (filter) => {
    observedFilter = filter;
    return makeQuery([
      { _id: new mongoose.Types.ObjectId(), questionId: visibleQuestion() },
      { _id: new mongoose.Types.ObjectId(), questionId: null },
    ]);
  });

  const response = await request('/users/me/bookmarks');
  assert.equal(response.status, 200);
  assert.equal(observedFilter.userId.toString(), user._id.toString());
  assert.equal(observedFilter.isBookmarked, true);
  assert.equal((await response.json()).data.length, 1);
});

test('bookmark deletion is scoped and retains independent practice state', async (t) => {
  const { request, user } = await startApi(t);
  const questionId = new mongoose.Types.ObjectId();
  let observedFilter;
  let updated = false;
  t.mock.method(BookmarkedQuestion, 'findOne', (filter) => {
    observedFilter = filter;
    return makeQuery({
      _id: new mongoose.Types.ObjectId(),
      practicedAt: new Date(),
    });
  });
  t.mock.method(BookmarkedQuestion, 'updateOne', async (filter, update) => {
    updated = true;
    assert.equal(filter.userId.toString(), user._id.toString());
    assert.equal(update.$set.isBookmarked, false);
    return { modifiedCount: 1 };
  });
  t.mock.method(BookmarkedQuestion, 'deleteOne', async () => {
    throw new Error('Practiced records must not be deleted.');
  });

  const response = await request(`/questions/${questionId}/bookmark`, {
    method: 'DELETE',
  });
  assert.equal(response.status, 200);
  assert.equal(updated, true);
  assert.equal(observedFilter.userId.toString(), user._id.toString());
  assert.equal(observedFilter.isBookmarked, true);
});

test('practice tracking is user-scoped and does not imply mastery or bookmark', async (t) => {
  const { request, user } = await startApi(t);
  const question = visibleQuestion();
  let observedFilter;
  let observedUpdate;
  let observedOptions;
  stubVisibleQuestion(t, question);
  t.mock.method(BookmarkedQuestion, 'findOneAndUpdate', (filter, update, options) => {
    observedFilter = filter;
    observedUpdate = update;
    observedOptions = options;
    return {
      ...makeQuery({
        questionId: question._id,
        practicedAt: new Date(),
        isBookmarked: false,
      }),
    };
  });

  const response = await request(`/questions/${question._id}/practice`, {
    method: 'PATCH',
    body: '{}',
  });
  assert.equal(response.status, 200);
  const result = (await response.json()).data;
  assert.equal(result.practiceRecorded, true);
  assert.equal(result.masteryAssessed, false);
  assert.equal(result.isBookmarked, false);
  assert.equal(observedFilter.userId.toString(), user._id.toString());
  assert.equal(observedFilter.questionId.toString(), question._id.toString());
  assert.equal(observedUpdate.$setOnInsert.isBookmarked, false);
  assert.equal(observedOptions.upsert, true);
});

test('missing user-owned bookmark does not expose another user’s record', async (t) => {
  const { request, user } = await startApi(t);
  const questionId = new mongoose.Types.ObjectId();
  let observedFilter;
  t.mock.method(BookmarkedQuestion, 'findOne', (filter) => {
    observedFilter = filter;
    return makeQuery(null);
  });

  const response = await request(`/questions/${questionId}/bookmark`, {
    method: 'DELETE',
  });
  assert.equal(response.status, 404);
  assert.equal(observedFilter.userId.toString(), user._id.toString());
  assert.equal(observedFilter.questionId.toString(), questionId.toString());
});

test('experience submission is pending, user-owned, and rejects mass assignment', async (t) => {
  const { request, user } = await startApi(t);
  const company = activeCompany();
  let created;
  t.mock.method(Company, 'findOne', (filter) => {
    assert.deepEqual(filter, { slug: 'google', isActive: true });
    return makeQuery(company);
  });
  t.mock.method(UserSubmittedInterviewExperience, 'create', async (data) => {
    created = data;
    return { _id: new mongoose.Types.ObjectId() };
  });

  const response = await request('/interview-experiences', {
    method: 'POST',
    body: JSON.stringify({
      companySlug: 'google',
      jobRole: 'Software Engineer',
      interviewRound: 'technical',
      interviewDate: '2026-03-10',
      sourceReference: 'Candidate notes',
      experienceText:
        'The interview covered data structures and included a discussion of trade-offs.',
      questionsAsked: ['How would you find a cycle in a linked list?'],
    }),
  });
  assert.equal(response.status, 201);
  const result = (await response.json()).data;
  assert.equal(result.moderationStatus, 'pending');
  assert.equal(created.userId.toString(), user._id.toString());
  assert.equal(created.companyId.toString(), company._id.toString());
  assert.equal(created.moderationStatus, 'pending');
  assert.equal(created.reviewedBy, null);

  const malicious = await request('/interview-experiences', {
    method: 'POST',
    body: JSON.stringify({
      companyName: 'Custom Company',
      jobRole: 'Software Engineer',
      interviewRound: 'technical',
      experienceText:
        'The interview covered data structures and included a discussion of trade-offs.',
      moderationStatus: 'approved',
    }),
  });
  assert.equal(malicious.status, 400);
});

test('duplicate interview experiences return a conflict and stay pending', async (t) => {
  const { request } = await startApi(t);
  t.mock.method(UserSubmittedInterviewExperience, 'create', async () => {
    const duplicateError = new Error('Duplicate key error');
    duplicateError.code = 11000;
    throw duplicateError;
  });

  const response = await request('/interview-experiences', {
    method: 'POST',
    body: JSON.stringify({
      companyName: 'Custom Company',
      jobRole: 'Software Engineer',
      interviewRound: 'technical',
      experienceText:
        'The interview covered data structures and included a discussion of trade-offs.',
    }),
  });
  assert.equal(response.status, 409);
  assert.match((await response.json()).message, /already submitted/i);
});

test('invalid IDs, filters, pagination, dates, and unauthenticated requests are rejected', async (t) => {
  const { request, baseUrl, user } = await startApi(t);
  const invalidDetail = await request('/questions/not-an-object-id');
  assert.equal(invalidDetail.status, 400);

  const invalidPage = await request('/companies/google/questions?page=0');
  assert.equal(invalidPage.status, 400);

  const invalidFilter = await request('/companies/google/questions?provenance=fake');
  assert.equal(invalidFilter.status, 400);

  const invalidDate = await request('/interview-experiences', {
    method: 'POST',
    body: JSON.stringify({
      companyName: 'Custom Company',
      jobRole: 'Software Engineer',
      interviewRound: 'technical',
      interviewDate: '2026-02-31',
      experienceText:
        'The interview covered data structures and included a discussion of trade-offs.',
    }),
  });
  assert.equal(invalidDate.status, 400);

  const unauthenticated = await fetch(`${baseUrl}/companies`);
  assert.equal(unauthenticated.status, 401);

  const malformedJson = await fetch(`${baseUrl}/interview-experiences`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${jwt.sign(
        { id: String(user._id), email: user.email },
        process.env.JWT_SECRET
      )}`,
      'Content-Type': 'application/json',
    },
    body: '{"experienceText":',
  });
  assert.equal(malformedJson.status, 400);
  assert.equal((await malformedJson.json()).message, 'Invalid JSON request body.');
});
