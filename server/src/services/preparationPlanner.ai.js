import {
  generateContent,
  getGeminiErrorMetadata,
} from '../config/gemini.config.js';
import Company from '../models/Company.model.js';
import {
  generateWithRetries,
  getRoadmapValidationCode,
  parseRoadmapJson,
  validateRoadmapDraft,
} from './preparationPlanner.utils.js';

const asServiceError = (message, statusCode, metadata = {}) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  Object.assign(error, metadata);
  return error;
};

const createRoadmapPrompt = ({ company, preferences }) => {
  const weeklySchedule = preferences.preparationDurationDays >= 30;
  const scheduleUnit = weeklySchedule ? 'weekly' : 'daily';
  const scheduleCount = weeklySchedule
    ? Math.ceil(preferences.preparationDurationDays / 7)
    : preferences.preparationDurationDays;
  const periodDays = weeklySchedule
    ? Array.from({ length: scheduleCount }, (_, index) => index * 7 + 1)
    : Array.from({ length: scheduleCount }, (_, index) => index + 1);
  const periodHourLimit =
    preferences.dailyStudyHours * (weeklySchedule ? 7 : 1);

  return `
Create a focused technology-learning roadmap for interview preparation. Return one valid JSON object, without markdown or extra text, using exactly this shape:
{
  "title": "string",
  "roadmap": "string",
  "importantTopics": ["string"],
  "technologyRoadmap": [{
    "technology": "exact selected technology",
    "learningObjectives": ["string"],
    "topics": [{
      "name": "string",
      "subtopics": ["string"],
      "learningObjectives": ["string"],
      "order": 1,
      "estimatedHours": 1,
      "practicalActivities": ["string"],
      "revisionMilestones": ["string"]
    }]
  }],
  "dailyTasks": [{
    "day": 1,
    "title": "string",
    "description": "string",
    "taskType": "topic_study",
    "technology": "exact selected technology",
    "topics": ["exact topic name"],
    "topicExplanation": "string",
    "estimatedHours": 1
  }]
}

Student preferences:
- Company context: ${company.name}. This is a general learning plan, not a record of actual interview questions.
- Job role: ${preferences.jobRole}
- Current skill level: ${preferences.currentSkillLevel}
- Preparation duration: ${preferences.preparationDurationDays} days (${scheduleUnit} schedule)
- Available study time: ${preferences.dailyStudyHours} hours per day
- Preferred programming language: ${preferences.preferredProgrammingLanguage}
- Selected technologies (use these exact names and do not add or omit any): ${JSON.stringify(preferences.selectedTechnologies)}

Create one technologyRoadmap entry for every selected technology, in the selected order. Include 3-6 ordered topics per technology. For each topic, provide meaningful subtopics, measurable learning objectives, realistic estimated hours, practical exercises or small implementation activities, and revision milestones. Order topics from prerequisite fundamentals to more advanced applications and adapt the depth to the student's skill level.

Create exactly ${scheduleCount} dailyTasks entries for the ${scheduleUnit} schedule. Set each entry's day field to the corresponding period start day: ${periodDays.join(', ')}. Distribute the selected technologies across the full schedule and ensure every selected technology appears at least once. Each task must reference 1-3 exact topic names from that technology's roadmap, use taskType "topic_study" or "revision", and stay within ${periodHourLimit} estimated hours for its ${scheduleUnit === 'weekly' ? 'week' : 'day'}. Schedule periodic review and practical application, increasing complexity gradually. Keep each description actionable and specific.

Use 3-20 concise importantTopics. Keep all objectives, explanations, activities and milestones practical and concise. Do not include interview question lists, question IDs, fake interview experiences, assessment scores, mastery claims, or statements that any question was asked by the company. Do not output fields outside the shape above.
`;
};

export const generateRoadmapDraft = async ({
  company,
  preferences,
  generate = generateContent,
}) => {
  let response;
  try {
    response = await generateWithRetries(
      generate,
      createRoadmapPrompt({ company, preferences }),
      {
        responseMimeType: 'application/json',
        temperature: 0.25,
        maxOutputTokens: 14000,
      }
    );
  } catch (error) {
    const metadata = getGeminiErrorMetadata(error);
    throw asServiceError(
      'The AI planner is temporarily unavailable. Your existing plan was not changed.',
      503,
      {
        failureStage: 'gemini_request',
        providerHttpStatus: metadata.httpStatus,
        providerCode: metadata.providerCode,
      }
    );
  }

  let parsedDraft;
  try {
    parsedDraft = parseRoadmapJson(response);
  } catch {
    throw asServiceError(
      'The AI returned a roadmap that could not be validated. No plan was saved; please try again.',
      502,
      { failureStage: 'json_parsing' }
    );
  }

  try {
    return validateRoadmapDraft(parsedDraft, {
      durationDays: preferences.preparationDurationDays,
      dailyStudyHours: preferences.dailyStudyHours,
      selectedTechnologies: preferences.selectedTechnologies,
    });
  } catch (error) {
    throw asServiceError(
      'The AI returned a roadmap that could not be validated. No plan was saved; please try again.',
      502,
      {
        failureStage: 'roadmap_validation',
        failureCode: error.failureCode || getRoadmapValidationCode(error),
      }
    );
  }
};

export const resolveCompanyBySlug = async (slug, companyModel = Company) => {
  const company = await companyModel.findOne({ slug, isActive: true })
    .select('name slug aliases')
    .lean();
  if (!company) {
    const error = new Error('Company not found.');
    error.statusCode = 404;
    throw error;
  }
  return company;
};
