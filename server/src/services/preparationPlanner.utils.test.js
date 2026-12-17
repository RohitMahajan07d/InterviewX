import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import PreparationPracticeAttempt from '../models/PreparationPracticeAttempt.model.js';
import UserPreparationPlan from '../models/UserPreparationPlan.model.js';
import {
  generateWithRetries,
  validateRoadmapDraft,
} from './preparationPlanner.utils.js';
import {
  calculatePreparationProgress,
  calculateReadiness,
  calculateTopicPerformance,
} from './preparationAnalytics.utils.js';

const selectedTechnologies = ['React'];

const createTechnologyRoadmap = () => ({
  technology: 'React',
  learningObjectives: ['Build accessible component-driven interfaces.'],
  topics: [
    {
      name: 'Component fundamentals',
      subtopics: ['Props', 'Composition'],
      learningObjectives: ['Compose reusable components with clear data flow.'],
      order: 1,
      estimatedHours: 3,
      practicalActivities: ['Build a reusable profile card.'],
      revisionMilestones: ['Explain props and composition from memory.'],
    },
    {
      name: 'State and effects',
      subtopics: ['Local state', 'Effect cleanup'],
      learningObjectives: ['Manage state and synchronize external effects safely.'],
      order: 2,
      estimatedHours: 4,
      practicalActivities: ['Build a searchable list with a controlled input.'],
      revisionMilestones: ['Review when an effect should be cleaned up.'],
    },
    {
      name: 'Testing and accessibility',
      subtopics: ['Semantic markup', 'Component tests'],
      learningObjectives: ['Test user-visible behavior and keyboard interaction.'],
      order: 3,
      estimatedHours: 3,
      practicalActivities: ['Add keyboard navigation and focused tests.'],
      revisionMilestones: ['Revisit accessible names and test queries.'],
    },
  ],
});

const makeDraft = () => ({
  title: 'A focused React learning roadmap',
  roadmap: 'Build React foundations, apply them in practical work, and revisit key concepts.',
  importantTopics: ['Components', 'State', 'Accessibility'],
  technologyRoadmap: [createTechnologyRoadmap()],
  dailyTasks: Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    const topic = createTechnologyRoadmap().topics[(day - 1) % 3];
    return {
      day,
      title: `${day % 2 ? 'Study' : 'Review'} ${topic.name}`,
      description: 'Study the concept, apply it in a small implementation, and summarize the trade-offs.',
      taskType: day % 2 ? 'topic_study' : 'revision',
      technology: 'React',
      topics: [topic.name],
      topicExplanation: 'Understand the underlying idea and apply it in a focused hands-on exercise.',
      estimatedHours: 1,
    };
  }),
});

test('technology roadmap validation accepts ordered topics and a complete daily schedule', () => {
  const normalized = validateRoadmapDraft(makeDraft(), {
    durationDays: 7,
    dailyStudyHours: 2,
    selectedTechnologies,
  });

  assert.equal(normalized.dailyTasks.length, 7);
  assert.equal(normalized.technologyRoadmap[0].topics[1].order, 2);
  assert.equal(normalized.dailyTasks[0].technology, 'React');
  assert.equal(Object.hasOwn(normalized.dailyTasks[0], 'questionIds'), false);
});

test('technology roadmap validation rejects unselected technologies and incomplete coverage', () => {
  const wrongTechnology = makeDraft();
  wrongTechnology.technologyRoadmap[0].technology = 'Angular';
  assert.throws(
    () => validateRoadmapDraft(wrongTechnology, {
      durationDays: 7,
      dailyStudyHours: 2,
      selectedTechnologies,
    }),
    /unsupported or duplicate technology/
  );

  const missingDay = makeDraft();
  missingDay.dailyTasks.pop();
  assert.throws(
    () => validateRoadmapDraft(missingDay, {
      durationDays: 7,
      dailyStudyHours: 2,
      selectedTechnologies,
    }),
    /one task for every preparation period/
  );

  const unrelatedTopic = makeDraft();
  unrelatedTopic.dailyTasks[0].topics = ['Unlisted topic'];
  assert.throws(
    () => validateRoadmapDraft(unrelatedTopic, {
      durationDays: 7,
      dailyStudyHours: 2,
      selectedTechnologies,
    }),
    /invalid topic/
  );
});

test('long preparation durations use bounded weekly schedule periods', () => {
  const draft = makeDraft();
  draft.dailyTasks = [1, 8, 15, 22, 29].map((day, index) => ({
    ...draft.dailyTasks[index],
    day,
    title: `Week ${index + 1} React learning`,
    estimatedHours: 8,
  }));
  const normalized = validateRoadmapDraft(draft, {
    durationDays: 30,
    dailyStudyHours: 2,
    selectedTechnologies,
  });
  assert.deepEqual(normalized.dailyTasks.map((task) => task.day), [1, 8, 15, 22, 29]);
});

test('Gemini requests retry only transient failures and remain bounded', async () => {
  let calls = 0;
  const response = await generateWithRetries(
    async (_prompt, config) => {
      calls += 1;
      assert.ok(config.abortSignal);
      if (calls === 1) {
        const error = new Error('Temporary service failure');
        error.statusCode = 503;
        throw error;
      }
      return '{"ok":true}';
    },
    'prompt',
    {},
    { maxAttempts: 2, sleep: async () => {} }
  );
  assert.equal(response, '{"ok":true}');
  assert.equal(calls, 2);

  calls = 0;
  await assert.rejects(
    generateWithRetries(
      async () => {
        calls += 1;
        const error = new Error('Invalid credentials');
        error.statusCode = 401;
        throw error;
      },
      'prompt',
      {},
      { maxAttempts: 3, sleep: async () => {} }
    ),
    /Invalid credentials/
  );
  assert.equal(calls, 1);
});

test('practice-attempt schema requires measured, user-owned self-assessed results', async () => {
  const validAttempt = new PreparationPracticeAttempt({
    userId: new mongoose.Types.ObjectId(),
    questionId: new mongoose.Types.ObjectId(),
    attemptId: 'attempt-12345678',
    category: 'dbms',
    result: 'correct',
    durationSeconds: 30,
  });
  await validAttempt.validate();

  const invalidAttempt = new PreparationPracticeAttempt({
    ...validAttempt.toObject(),
    result: 'mastered',
  });
  await assert.rejects(invalidAttempt.validate(), mongoose.Error.ValidationError);

  const indexes = PreparationPracticeAttempt.schema.indexes();
  assert.ok(indexes.some(([keys, options]) =>
    keys.userId === 1 && keys.attemptId === 1 && options.unique
  ));
});

test('topic analysis requires evidence and keeps historical ungraded practice separate', () => {
  const topics = calculateTopicPerformance(
    [
      { _id: 'dbms', attempts: 3, correct: 1 },
      { _id: 'sql', attempts: 4, correct: 3 },
    ],
    [{ _id: 'operating_systems', count: 2 }]
  );
  assert.equal(topics.find((topic) => topic.category === 'dbms').status, 'weak');
  assert.equal(topics.find((topic) => topic.category === 'sql').status, 'strong');
  assert.equal(
    topics.find((topic) => topic.category === 'operating_systems').status,
    'insufficient_data'
  );
  assert.equal(
    topics.find((topic) => topic.category === 'data_structures_algorithms').status,
    'not_practiced'
  );
});

test('readiness excludes task completion and remains unavailable without measured evidence', () => {
  const plan = {
    _id: new mongoose.Types.ObjectId(),
    preparationDurationDays: 7,
    dailyTasks: [
      { day: 1, status: 'completed', estimatedHours: 1 },
      { day: 1, status: 'in_progress', estimatedHours: 1 },
    ],
  };
  const progress = calculatePreparationProgress(
    plan,
    { total: 0 },
    { total: 0 },
    2,
    []
  );
  assert.equal(progress.completedDays, 0);
  assert.equal(progress.inProgressTasks, 1);
  assert.equal(progress.pendingTasks, 0);
  assert.equal(progress.allPractice.attempted, 2);
  assert.equal(progress.allPractice.gradedAttempts, 0);

  const notReady = calculateReadiness(
    progress,
    calculateTopicPerformance(),
    { completedAssessments: 0, questions: 0, accuracyPercentage: null }
  );
  assert.equal(notReady.score, null);
  assert.equal(notReady.status, 'not_enough_data');

  const fullyCompleted = calculatePreparationProgress(
    { ...plan, dailyTasks: plan.dailyTasks.map((task) => ({ ...task, status: 'completed' })) },
    { total: 0 },
    { total: 0 }
  );
  assert.equal(fullyCompleted.taskCompletionPercentage, 100);
  assert.equal(
    calculateReadiness(
      fullyCompleted,
      calculateTopicPerformance(),
      { completedAssessments: 0, questions: 0, accuracyPercentage: null }
    ).status,
    'not_enough_data'
  );

  const practiceTopics = calculateTopicPerformance([
    { _id: 'dbms', attempts: 3, correct: 3 },
    { _id: 'sql', attempts: 3, correct: 2 },
  ]);
  const practice = calculatePreparationProgress(plan, { total: 6, correct: 5 }, { total: 6, correct: 5 });
  const ready = calculateReadiness(
    practice,
    practiceTopics,
    { completedAssessments: 0, questions: 0, accuracyPercentage: null }
  );
  assert.equal(ready.score, 83);
  assert.equal(ready.status, 'good_preparation');
  assert.match(ready.explanation, /Task completion.*do not increase/);
});

test('preparation plan schema keeps technology progress alongside legacy question references', async () => {
  const indexes = UserPreparationPlan.schema.indexes();
  assert.equal(
    indexes.filter(([keys]) => Object.keys(keys).length === 1 && keys.userId === 1).length,
    1
  );
  assert.ok(indexes.some(([keys]) =>
    keys.userId === 1 && keys.status === 1 && keys.updatedAt === -1
  ));
  assert.ok(indexes.some(([keys]) => keys.userId === 1 && keys.createdAt === -1));
  assert.ok(indexes.some(([keys, options]) =>
    keys.userId === 1 &&
    options.unique === true &&
    options.partialFilterExpression?.status === 'active'
  ));
  assert.equal(
    UserPreparationPlan.schema.path('dailyTasks').schema.path('questionIds').instance,
    'Array'
  );
  assert.equal(UserPreparationPlan.schema.path('technologyRoadmap').instance, 'Array');
  assert.equal(UserPreparationPlan.schema.path('selectedTechnologies').instance, 'Array');
});
