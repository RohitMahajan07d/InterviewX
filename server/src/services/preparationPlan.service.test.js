import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mergeCompletedTopics,
  normalizePlanPreferences,
  preserveRoadmapProgress,
} from './preparationPlan.service.js';

const preferences = {
  companySlug: 'google',
  jobRole: 'Software Developer',
  currentSkillLevel: 'beginner',
  preparationDurationDays: 7,
  dailyStudyHours: 2,
  preferredProgrammingLanguage: 'Python',
  selectedTechnologies: ['  React  ', 'Node.js'],
};

test('preparation preferences normalize custom technology names and reject duplicates', () => {
  const normalized = normalizePlanPreferences(preferences);
  assert.deepEqual(normalized.selectedTechnologies, ['React', 'Node.js']);

  assert.throws(
    () => normalizePlanPreferences({
      ...preferences,
      selectedTechnologies: ['React', ' react '],
    }),
    /duplicate technologies/
  );
  assert.throws(
    () => normalizePlanPreferences({
      ...preferences,
      selectedTechnologies: Array.from({ length: 8 }, (_, index) => `Technology ${index}`),
    }),
    /one and seven technologies/
  );
});

test('roadmap regeneration carries forward completed topics and matching task progress', () => {
  const completedAt = new Date('2026-03-01T10:00:00.000Z');
  const startedAt = new Date('2026-03-02T10:00:00.000Z');
  const current = {
    completedTopics: [{ technology: 'React', topic: 'State' }],
    dailyTasks: [
      {
        _id: 'completed-task',
        status: 'completed',
        completedAt,
        startedAt: completedAt,
        technology: 'React',
        topics: ['Components'],
      },
      {
        _id: 'started-task',
        status: 'in_progress',
        startedAt,
        technology: 'React',
        topics: ['Effects'],
      },
    ],
  };
  const draft = {
    dailyTasks: [
      { day: 1, title: 'Review components', technology: 'React', topics: ['Components'] },
      { day: 2, title: 'Study effects', technology: 'React', topics: ['Effects'] },
      { day: 3, title: 'Learn routing', technology: 'React', topics: ['Routing'] },
    ],
  };

  const completedTopics = mergeCompletedTopics(current);
  const dailyTasks = preserveRoadmapProgress(draft, current);
  assert.equal(completedTopics.size, 2);
  assert.deepEqual(dailyTasks.map((task) => task.status), ['completed', 'in_progress', 'pending']);
  assert.equal(dailyTasks[0]._id, 'completed-task');
  assert.equal(dailyTasks[0].completedAt, completedAt);
  assert.equal(dailyTasks[1]._id, 'started-task');
  assert.equal(dailyTasks[1].startedAt, startedAt);
});
