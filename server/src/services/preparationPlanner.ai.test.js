import assert from 'node:assert/strict';
import test from 'node:test';
import { getGeminiErrorMetadata } from '../config/gemini.config.js';
import { generateRoadmapDraft } from './preparationPlanner.ai.js';
import { getRoadmapValidationCode } from './preparationPlanner.utils.js';

const preferences = {
  companySlug: 'google',
  jobRole: 'Software Developer',
  currentSkillLevel: 'beginner',
  preparationDurationDays: 7,
  dailyStudyHours: 2,
  preferredProgrammingLanguage: 'Python',
  selectedTechnologies: ['React'],
};

const createDraft = () => ({
  title: 'A focused React learning roadmap',
  roadmap: 'Build React foundations, apply them in practical work, and revisit key concepts.',
  importantTopics: ['Components', 'State', 'Accessibility'],
  technologyRoadmap: [{
    technology: 'React',
    learningObjectives: ['Build accessible component-driven interfaces.'],
    topics: [
      {
        name: 'Components',
        subtopics: ['Props', 'Composition'],
        learningObjectives: ['Compose reusable components with clear data flow.'],
        order: 1,
        estimatedHours: 3,
        practicalActivities: ['Build a reusable profile card.'],
        revisionMilestones: ['Explain props and composition from memory.'],
      },
      {
        name: 'State',
        subtopics: ['Local state', 'Effects'],
        learningObjectives: ['Manage state and synchronize external effects safely.'],
        order: 2,
        estimatedHours: 4,
        practicalActivities: ['Build a searchable list.'],
        revisionMilestones: ['Review effect cleanup.'],
      },
      {
        name: 'Accessibility',
        subtopics: ['Semantic markup', 'Keyboard support'],
        learningObjectives: ['Test user-visible behavior and keyboard interaction.'],
        order: 3,
        estimatedHours: 3,
        practicalActivities: ['Add keyboard navigation and focused tests.'],
        revisionMilestones: ['Review accessible names and test queries.'],
      },
    ],
  }],
  dailyTasks: Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    const topic = ['Components', 'State', 'Accessibility'][(day - 1) % 3];
    return {
      day,
      title: `${day % 2 ? 'Study' : 'Review'} ${topic}`,
      description: 'Study the concept, apply it in a small implementation, and summarize the trade-offs.',
      taskType: day % 2 ? 'topic_study' : 'revision',
      technology: 'React',
      topics: [topic],
      topicExplanation: 'Understand the underlying idea and apply it in a focused hands-on exercise.',
      estimatedHours: 1,
    };
  }),
});

const createRequest = (generate) => ({
  company: { name: 'Google' },
  preferences,
  generate,
});

test('planner uses Gemini JSON mode and validates a technology-specific roadmap', async () => {
  let observedConfig;
  let observedPrompt;
  const result = await generateRoadmapDraft({
    ...createRequest(async (prompt, config) => {
      observedPrompt = prompt;
      observedConfig = config;
      return JSON.stringify(createDraft());
    }),
  });

  assert.equal(observedConfig.responseMimeType, 'application/json');
  assert.equal(Object.hasOwn(observedConfig, 'responseJsonSchema'), false);
  assert.ok(observedConfig.abortSignal);
  assert.match(observedPrompt, /Selected technologies/);
  assert.match(observedPrompt, /exactly 7 dailyTasks entries/);
  assert.match(observedPrompt, /Do not include interview question lists/);
  assert.doesNotMatch(observedPrompt, /questionIds|Available published practice questions/i);
  assert.equal(result.dailyTasks.length, 7);
  assert.equal(result.technologyRoadmap[0].technology, 'React');
  assert.equal(result.technologyRoadmap[0].topics[0].order, 1);
});

test('planner preserves safe provider status and code at the Gemini failure stage', async () => {
  const providerError = new Error('sensitive provider response must not be forwarded');
  providerError.statusCode = 400;
  providerError.providerCode = 'INVALID_ARGUMENT';

  await assert.rejects(
    generateRoadmapDraft(createRequest(async () => {
      throw providerError;
    })),
    (error) => {
      assert.equal(error.statusCode, 503);
      assert.equal(error.failureStage, 'gemini_request');
      assert.equal(error.providerHttpStatus, 400);
      assert.equal(error.providerCode, 'INVALID_ARGUMENT');
      assert.doesNotMatch(error.message, /sensitive provider response/);
      return true;
    }
  );
});

test('planner reports JSON parsing and roadmap validation as distinct stages', async () => {
  await assert.rejects(
    generateRoadmapDraft(createRequest(async () => 'not-json')),
    (error) => {
      assert.equal(error.failureStage, 'json_parsing');
      assert.equal(error.statusCode, 502);
      return true;
    }
  );

  const invalidDraft = createDraft();
  invalidDraft.technologyRoadmap = [];
  await assert.rejects(
    generateRoadmapDraft(createRequest(async () => JSON.stringify(invalidDraft))),
    (error) => {
      assert.equal(error.failureStage, 'roadmap_validation');
      assert.equal(error.failureCode, 'technology_roadmap_invalid');
      assert.equal(error.statusCode, 502);
      return true;
    }
  );
});

test('Gemini diagnostics expose only HTTP status and a safe provider code', () => {
  const error = new Error(JSON.stringify({
    error: {
      code: 400,
      status: 'INVALID_ARGUMENT',
      message: 'sensitive payload content',
    },
  }));

  assert.deepEqual(getGeminiErrorMetadata(error), {
    httpStatus: 400,
    providerCode: 'INVALID_ARGUMENT',
  });
});

test('roadmap diagnostic codes do not include raw validation messages', () => {
  assert.equal(
    getRoadmapValidationCode(new Error('Task references an unavailable question.')),
    'invalid_roadmap'
  );
  assert.equal(
    getRoadmapValidationCode(new Error('The technology roadmap contains duplicate topics.')),
    'technology_roadmap_invalid'
  );
});
