import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import InterviewQuestion from '../models/InterviewQuestion.model.js';
import { COMPANY_QUESTION_DATA } from './companyQuestionData.js';
import { seedCompanyQuestions } from './companyQuestionSeeder.js';

const companySlugs = ['google', 'amazon', 'microsoft', 'tcs', 'infosys', 'accenture'];

test('curated question seeding validates, inserts once, and is idempotent', async (t) => {
  const companies = companySlugs.map((slug) => ({
    _id: new mongoose.Types.ObjectId(),
    slug,
    name: slug,
  }));
  const byId = new Map();
  const byTitle = [];
  let inserted = 0;
  const companyModel = {
    find() {
      return {
        select() { return this; },
        lean: async () => companies,
      };
    },
  };

  t.mock.method(InterviewQuestion, 'findById', (id) => ({
    lean: async () => byId.get(String(id)) || null,
  }));
  t.mock.method(InterviewQuestion, 'findOne', (filter) => ({
    select() { return this; },
    lean: async () => byTitle.find((question) =>
      String(question.companyId) === String(filter.companyId) &&
      new RegExp(filter.title.$regex, filter.title.$options).test(question.title)
    ) || null,
  }));
  t.mock.method(InterviewQuestion, 'create', async (document) => {
    const stored = {
      ...document,
      companyId: new mongoose.Types.ObjectId(document.companyId),
    };
    byId.set(String(stored._id), stored);
    byTitle.push(stored);
    inserted += 1;
    return stored;
  });
  t.mock.method(InterviewQuestion, 'updateOne', async () => ({
    matchedCount: 1,
    modifiedCount: 1,
  }));

  const firstRun = await seedCompanyQuestions({ companyModel });
  assert.equal(firstRun.inserted, 150);
  assert.equal(firstRun.skipped, 0);
  assert.equal(firstRun.updated, 0);
  assert.equal(inserted, 150);
  assert.equal(byId.size, 150);
  assert.equal(firstRun.categoryCounts.data_structures_algorithms, 30);
  assert.equal(firstRun.companyCounts.google, 25);
  assert.ok([...byId.values()].every((question) =>
    question.provenance === 'curated_practice' &&
    question.verificationStatus === 'not_applicable' &&
    question.publicationStatus === 'published'
  ));

  const secondRun = await seedCompanyQuestions({ companyModel });
  assert.equal(secondRun.inserted, 0);
  assert.equal(secondRun.skipped, 150);
  assert.equal(secondRun.updated, 0);
  assert.equal(inserted, 150);
});

test('dry-run validates and plans the complete collection without writes', async (t) => {
  const companies = companySlugs.map((slug) => ({
    _id: new mongoose.Types.ObjectId(),
    slug,
    name: slug,
  }));
  let insertCalls = 0;
  t.mock.method(InterviewQuestion, 'findById', () => ({ lean: async () => null }));
  t.mock.method(InterviewQuestion, 'findOne', () => ({
    select() { return this; },
    lean: async () => null,
  }));
  t.mock.method(InterviewQuestion, 'create', async () => { insertCalls += 1; });
  const result = await seedCompanyQuestions({
    dryRun: true,
    companyModel: {
      find() {
        return {
          select() { return this; },
          lean: async () => companies,
        };
      },
    },
    questionData: COMPANY_QUESTION_DATA,
  });

  assert.equal(result.dryRun, true);
  assert.equal(result.wouldInsert, 150);
  assert.equal(insertCalls, 0);
});

test('duplicate seed titles fail validation before company lookup or writes', async () => {
  let companyLookups = 0;
  const duplicatedData = COMPANY_QUESTION_DATA.map((record) => ({ ...record }));
  duplicatedData[1].title = duplicatedData[0].title;

  await assert.rejects(
    seedCompanyQuestions({
      companyModel: {
        find() {
          companyLookups += 1;
          throw new Error('company lookup should not occur');
        },
      },
      questionData: duplicatedData,
    }),
    /Duplicate curated question title/
  );
  assert.equal(companyLookups, 0);
});
