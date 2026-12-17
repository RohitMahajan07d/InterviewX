import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';
import Company from '../models/Company.model.js';
import InterviewQuestion from '../models/InterviewQuestion.model.js';
import connectDB from '../config/db.config.js';
import {
  EXPECTED_CATEGORY_COUNTS,
  REQUIRED_COMPANIES,
  getCuratedQuestionId,
  seedCompanyQuestions,
} from './companyQuestionSeeder.js';
import { COMPANY_QUESTION_DATA } from './companyQuestionData.js';

const verifySeededData = async () => {
  const ids = COMPANY_QUESTION_DATA.map(getCuratedQuestionId);
  const questions = await InterviewQuestion.find({ _id: { $in: ids } })
    .select('companyId category provenance publicationStatus verificationStatus')
    .lean();
  const companyIds = [...new Set(questions.map((question) => String(question.companyId)))];
  const companies = await Company.find({ _id: { $in: companyIds } })
    .select('_id slug')
    .lean();
  const slugsByCompanyId = new Map(
    companies.map((company) => [String(company._id), company.slug])
  );
  const categoryCounts = {};
  const companyCounts = {};
  let visibleTotal = 0;

  for (const question of questions) {
    categoryCounts[question.category] = (categoryCounts[question.category] || 0) + 1;
    const slug = slugsByCompanyId.get(String(question.companyId));
    if (slug) companyCounts[slug] = (companyCounts[slug] || 0) + 1;
    if (
      question.provenance === 'curated_practice' &&
      question.publicationStatus === 'published' &&
      question.verificationStatus === 'not_applicable'
    ) {
      visibleTotal += 1;
    }
  }

  const invalidCategoryCounts = Object.entries(EXPECTED_CATEGORY_COUNTS).filter(
    ([category, expected]) => categoryCounts[category] !== expected
  );
  const invalidCompanyCounts = REQUIRED_COMPANIES.filter(
    (slug) => companyCounts[slug] !== 25
  );
  return {
    total: questions.length,
    visibleTotal,
    categoryCounts,
    companyCounts,
    invalidCategoryCounts,
    invalidCompanyCounts,
  };
};

const run = async () => {
  const dryRun = process.argv.includes('--dry-run');
  try {
    await connectDB();
    const seedResult = await seedCompanyQuestions({ dryRun });
    const verification = dryRun ? null : await verifySeededData();
    console.log(JSON.stringify({
      database: mongoose.connection.name,
      dryRun,
      seedResult,
      verification,
    }, null, 2));
    if (
      !dryRun &&
      (verification.total !== 150 ||
        verification.visibleTotal !== 150 ||
        verification.invalidCategoryCounts.length ||
        verification.invalidCompanyCounts.length)
    ) {
      throw new Error(
        `Seed verification failed: ${verification.visibleTotal} of 150 expected questions are visible.`
      );
    }
  } catch (error) {
    console.error('Company question seeding failed:', error.name || 'Error', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

const executedDirectly =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (executedDirectly) {
  await run();
}
