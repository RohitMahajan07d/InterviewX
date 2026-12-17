import { QUESTION_CATEGORIES } from '../constants/companyPreparation.js';

const percentage = (numerator, denominator) =>
  denominator > 0 ? Math.round((numerator / denominator) * 100) : null;

const toUtcDay = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
};

export const calculatePreparationProgress = (
  plan,
  planAttemptSummary,
  overallAttemptSummary,
  legacyPracticeCount = 0,
  recentCompletedAt = []
) => {
  const tasks = plan.dailyTasks || [];
  const tasksByDay = new Map();
  for (const task of tasks) {
    const group = tasksByDay.get(task.day) || [];
    group.push(task);
    tasksByDay.set(task.day, group);
  }
  const completedTasks = tasks.filter((task) => task.status === 'completed');
  const inProgressTasks = tasks.filter((task) => task.status === 'in_progress');
  const completedPeriods = [...tasksByDay.values()].filter(
    (dayTasks) => dayTasks.length > 0 && dayTasks.every((task) => task.status === 'completed')
  ).length;
  const scheduleUnit = plan.scheduleUnit || 'daily';
  const completedDays =
    scheduleUnit === 'weekly'
      ? [...tasksByDay.entries()]
          .filter(([, dayTasks]) => dayTasks.length > 0 && dayTasks.every((task) => task.status === 'completed'))
          .reduce(
            (total, [startDay]) =>
              total + Math.min(7, plan.preparationDurationDays - startDay + 1),
            0
          )
      : completedPeriods;
  const taskCompletionPercentage = percentage(completedTasks.length, tasks.length);
  const activeDays = new Set(
    recentCompletedAt.map(toUtcDay).filter((date) => date !== null)
  ).size;

  const attemptSummary = (summary = {}, legacyCount = 0) => ({
    attempted: (summary.total || 0) + legacyCount,
    gradedAttempts: summary.total || 0,
    unscoredHistoricalQuestions: legacyCount,
    correct: summary.correct || 0,
    incorrect: summary.incorrect || 0,
    accuracyPercentage: percentage(summary.correct || 0, summary.total || 0),
    timeSpentSeconds: summary.timeSpentSeconds || 0,
  });

  return {
    planId: String(plan._id),
    preparationDays: plan.preparationDurationDays,
    scheduleUnit,
    totalPeriods: tasksByDay.size,
    completedPeriods,
    pendingPeriods: Math.max(0, tasksByDay.size - completedPeriods),
    completedDays,
    pendingDays: Math.max(0, plan.preparationDurationDays - completedDays),
    totalTasks: tasks.length,
    completedTasks: completedTasks.length,
    inProgressTasks: inProgressTasks.length,
    pendingTasks: tasks.length - completedTasks.length - inProgressTasks.length,
    taskCompletionPercentage,
    estimatedHoursCompleted: Number(
      completedTasks.reduce((total, task) => total + task.estimatedHours, 0).toFixed(2)
    ),
    activePreparationDaysInLastWeek: activeDays,
    planPractice: attemptSummary(planAttemptSummary),
    allPractice: attemptSummary(overallAttemptSummary, legacyPracticeCount),
  };
};

export const calculateTopicPerformance = (aggregates = [], legacyPractice = []) => {
  const byCategory = new Map(aggregates.map((item) => [item._id, item]));
  const legacyByCategory = new Map(
    legacyPractice.map((item) => [item._id, item.count || 0])
  );
  return QUESTION_CATEGORIES.map((category) => {
    const aggregate = byCategory.get(category);
    const attempts = aggregate?.attempts || 0;
    const unscoredHistoricalQuestions = legacyByCategory.get(category) || 0;
    const correct = aggregate?.correct || 0;
    const accuracyPercentage = percentage(correct, attempts);
    let status = 'not_practiced';
    if ((attempts > 0 && attempts < 3) || unscoredHistoricalQuestions > 0) {
      status = 'insufficient_data';
    }
    if (attempts >= 3 && accuracyPercentage < 50) status = 'weak';
    if (attempts >= 3 && accuracyPercentage >= 50 && accuracyPercentage < 75) {
      status = 'needs_revision';
    }
    if (attempts >= 3 && accuracyPercentage >= 75) status = 'strong';

    return {
      category,
      attempts,
      unscoredHistoricalQuestions,
      correct,
      incorrect: Math.max(0, attempts - correct),
      accuracyPercentage,
      status,
    };
  });
};

export const calculateReadiness = (
  progress,
  topicPerformance,
  assessmentSummary,
  recentCompletedAt = []
) => {
  const practicedTopics = topicPerformance.filter((topic) => topic.attempts >= 3).length;
  const hasPracticeEvidence =
    progress.allPractice.gradedAttempts >= 3 && practicedTopics >= 2;
  const hasAssessmentEvidence =
    assessmentSummary.completedAssessments >= 1 && assessmentSummary.questions >= 3;
  const hasEvidence = hasPracticeEvidence || hasAssessmentEvidence;

  if (!hasEvidence) {
    return {
      score: null,
      status: 'not_enough_data',
      explanation:
        'Record at least three self-assessed practice answers across two topics, or complete a multi-question assessment, to establish a readiness baseline.',
      taskCompletionPercentage: progress.taskCompletionPercentage,
      practiceAccuracy: progress.allPractice.accuracyPercentage,
      assessmentAccuracy: assessmentSummary.accuracyPercentage,
      consistencyPercentage: Math.round(
        (Math.min(recentCompletedAt.length, 7) / 7) * 100
      ),
      evidence: {
        practiceAttempts: progress.allPractice.attempted,
        practicedTopics,
        completedAssessments: assessmentSummary.completedAssessments,
        assessedQuestions: assessmentSummary.questions,
        hasPracticeEvidence,
        hasAssessmentEvidence,
      },
      disclaimer: 'This assessment is a study signal, not a guarantee of interview readiness.',
    };
  }

  const consistencyPercentage = Math.round(
    (Math.min(recentCompletedAt.length, 7) / 7) * 100
  );
  const score =
    hasPracticeEvidence && hasAssessmentEvidence
      ? Math.round(
          progress.allPractice.accuracyPercentage * 0.7 +
            assessmentSummary.accuracyPercentage * 0.3
        )
      : hasPracticeEvidence
        ? progress.allPractice.accuracyPercentage
        : assessmentSummary.accuracyPercentage;
  const status =
    score < 40
      ? 'needs_improvement'
      : score < 65
        ? 'developing'
        : 'good_preparation';

  return {
    score,
    status,
    explanation:
      'Readiness is based on recorded self-assessed practice accuracy and completed assessment results. Task completion and consistency are tracked separately and do not increase the readiness score.',
    taskCompletionPercentage: progress.taskCompletionPercentage,
    practiceAccuracy: progress.allPractice.accuracyPercentage,
    assessmentAccuracy: assessmentSummary.accuracyPercentage,
    consistencyPercentage,
    evidence: {
      practiceAttempts: progress.allPractice.attempted,
      practicedTopics,
      completedAssessments: assessmentSummary.completedAssessments,
      assessedQuestions: assessmentSummary.questions,
      hasPracticeEvidence,
      hasAssessmentEvidence,
    },
    disclaimer: 'This assessment is a study signal, not a guarantee of interview readiness.',
  };
};
