import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDashboardAnalytics } from './history.service.js';
import { ensureInterviewCompleted } from '../utils/interviewCompletion.utils.js';

test('builds chronological analytics from persisted scores and feedback', () => {
  const interviews = [
    {
      _id: 'first',
      role: 'Frontend Engineer',
      status: 'completed',
      overallScore: 60,
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T11:00:00.000Z',
      completedAt: '2026-01-02T11:00:00.000Z',
      feedback: {
        overallScore: 60,
        categoryScores: {
          communicationSkills: { score: 70 },
          technicalKnowledge: { score: 50 },
        },
        strengths: ['Clear examples'],
        areasOfImprovement: ['Add more technical detail'],
      },
    },
    {
      _id: 'second',
      role: 'Frontend Engineer',
      status: 'completed',
      overallScore: 80,
      createdAt: '2026-02-01T10:00:00.000Z',
      updatedAt: '2026-02-01T11:00:00.000Z',
      completedAt: '2026-02-02T11:00:00.000Z',
      feedback: {
        overallScore: 80,
        categoryScores: {
          communicationSkills: { score: 90 },
          problemSolving: { score: 80 },
        },
        strengths: ['Strong reasoning'],
        areasOfImprovement: ['Explain trade-offs'],
      },
    },
  ];

  const analytics = buildDashboardAnalytics([...interviews].reverse(), 3);

  assert.equal(analytics.totalSessions, 3);
  assert.equal(analytics.completedInterviews, 2);
  assert.equal(analytics.averageScore, 70);
  assert.equal(analytics.latestScore, 80);
  assert.equal(analytics.previousScore, 60);
  assert.equal(analytics.scoreChange, 20);
  assert.equal(analytics.scoreTrend, 'up');
  assert.deepEqual(
    analytics.performanceHistory.map(({ interviewNumber, score }) => ({
      interviewNumber,
      score,
    })),
    [
      { interviewNumber: 1, score: 60 },
      { interviewNumber: 2, score: 80 },
    ]
  );
  assert.deepEqual(
    analytics.performanceHistory.map(({ id, label }) => ({ id, label })),
    [
      { id: 'first', label: 'Interview #1' },
      { id: 'second', label: 'Interview #2' },
    ]
  );
  assert.deepEqual(
    analytics.skillAnalytics.map(({ key, score }) => ({ key, score })),
    [
      { key: 'communicationSkills', score: 80 },
      { key: 'technicalKnowledge', score: 50 },
      { key: 'problemSolving', score: 80 },
    ]
  );
  assert.deepEqual(analytics.strengths, ['Strong reasoning']);
  assert.deepEqual(analytics.areasOfImprovement, ['Explain trade-offs']);
});

test('does not invent scores when interviews or feedback scores are missing', () => {
  const emptyAnalytics = buildDashboardAnalytics([], 0);
  assert.equal(emptyAnalytics.averageScore, null);
  assert.equal(emptyAnalytics.latestScore, null);
  assert.equal(emptyAnalytics.performanceHistory.length, 0);
  assert.equal(emptyAnalytics.skillAnalytics.length, 0);

  const unscoredAnalytics = buildDashboardAnalytics(
    [
      {
        _id: 'pending-feedback',
        role: 'Product Designer',
        status: 'completed',
        overallScore: null,
        createdAt: '2026-03-01T10:00:00.000Z',
        updatedAt: '2026-03-01T11:00:00.000Z',
        feedback: null,
      },
    ],
    1
  );

  assert.equal(unscoredAnalytics.completedInterviews, 1);
  assert.equal(unscoredAnalytics.latestScore, null);
  assert.equal(unscoredAnalytics.averageScore, null);
  assert.equal(unscoredAnalytics.scoreChange, null);
  assert.equal(unscoredAnalytics.performanceHistory.length, 0);
  assert.equal(unscoredAnalytics.recentInterviews[0].hasFeedback, false);
});

test('reports one real score without claiming an interview-to-interview trend', () => {
  const analytics = buildDashboardAnalytics(
    [
      {
        _id: 'only-score',
        role: 'Data Analyst',
        status: 'completed',
        overallScore: 74,
        createdAt: '2026-04-01T10:00:00.000Z',
        updatedAt: '2026-04-01T11:00:00.000Z',
        feedback: { overallScore: 74 },
      },
    ],
    1
  );

  assert.equal(analytics.completedInterviews, 1);
  assert.equal(analytics.averageScore, 74);
  assert.equal(analytics.latestScore, 74);
  assert.equal(analytics.scoreChange, null);
  assert.equal(analytics.scoreTrend, null);
  assert.equal(analytics.performanceHistory.length, 1);
});

test('latest and previous scores skip completed interviews without valid feedback scores', () => {
  const analytics = buildDashboardAnalytics(
    [
      {
        _id: 'scored-before',
        status: 'completed',
        overallScore: 68,
        completedAt: '2026-01-01T10:00:00.000Z',
        feedback: { overallScore: 68 },
      },
      {
        _id: 'pending-feedback',
        status: 'completed',
        overallScore: null,
        completedAt: '2026-01-02T10:00:00.000Z',
        feedback: null,
      },
      {
        _id: 'latest-scored',
        status: 'completed',
        overallScore: 82,
        completedAt: '2026-01-03T10:00:00.000Z',
        feedback: { overallScore: 82 },
      },
    ],
    3
  );

  assert.equal(analytics.latestScore, 82);
  assert.equal(analytics.previousScore, 68);
  assert.equal(analytics.scoreChange, 14);
  assert.equal(analytics.scoredCount, 2);
});

test('does not treat the legacy zero fallback as a saved score', () => {
  const analytics = buildDashboardAnalytics(
    [
      {
        _id: 'missing-feedback-score',
        role: 'QA Engineer',
        status: 'completed',
        overallScore: 0,
        createdAt: '2026-05-01T10:00:00.000Z',
        updatedAt: '2026-05-01T11:00:00.000Z',
        feedback: { strengths: ['Thorough test cases'] },
      },
    ],
    1
  );

  assert.equal(analytics.latestScore, null);
  assert.equal(analytics.averageScore, null);
  assert.equal(analytics.performanceHistory.length, 0);
});

test('does not finalize or count an in-progress interview as completed', async (t) => {
  await assert.rejects(
    async () => ensureInterviewCompleted({ status: 'in_progress' }),
    (error) => error.statusCode === 409
  );
});
