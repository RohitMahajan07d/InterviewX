import mongoose from 'mongoose';
import Interview from '../models/Interview.model.js';

const requireInterviewId = (value) => {
  if (!mongoose.isObjectIdOrHexString(value)) {
    const error = new Error('Invalid interview id.');
    error.statusCode = 400;
    throw error;
  }
  return new mongoose.Types.ObjectId(value);
};

const notFoundError = () => {
  const error = new Error('Interview not found.');
  error.statusCode = 404;
  return error;
};

const scoreFrom = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
    ? value
    : null;

const interviewScore = (interview) => {
  if (interview.feedback && typeof interview.feedback === 'object') {
    return scoreFrom(interview.feedback.overallScore);
  }
  return scoreFrom(interview.overallScore);
};

const completionDate = (interview) =>
  interview.completedAt || interview.updatedAt || interview.createdAt;

const feedbackItems = (value) =>
  Array.isArray(value)
    ? value.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
    : [];

const hasFeedback = (feedback) =>
  Boolean(feedback && typeof feedback === 'object' && Object.keys(feedback).length);

const skillCategories = [
  ['communicationSkills', 'Communication'],
  ['technicalKnowledge', 'Technical knowledge'],
  ['problemSolving', 'Problem-solving'],
  ['confidence', 'Confidence'],
  ['codeQuality', 'Code quality'],
];

export const buildDashboardAnalytics = (completedInterviews, totalSessions) => {
  const chronologicalInterviews = [...completedInterviews].sort((left, right) => {
    const dateDifference =
      new Date(completionDate(left) || 0).getTime() -
      new Date(completionDate(right) || 0).getTime();
    return dateDifference || String(left._id).localeCompare(String(right._id));
  });
  const scoredInterviews = chronologicalInterviews
    .map((interview, index) => ({
      interview,
      interviewNumber: index + 1,
      score: interviewScore(interview),
    }))
    .filter(({ score }) => score !== null);

  const performanceHistory = scoredInterviews.map(({ interview, interviewNumber, score }) => ({
    id: String(interview._id),
    interviewNumber,
    label: `Interview #${interviewNumber}`,
    role: interview.role,
    score,
    date: completionDate(interview),
  }));
  const averageScore = scoredInterviews.length
    ? Math.round(
        scoredInterviews.reduce((sum, item) => sum + item.score, 0) /
          scoredInterviews.length
      )
    : null;
  const latestScoredInterview = scoredInterviews[scoredInterviews.length - 1];
  const previousScoredInterview = scoredInterviews[scoredInterviews.length - 2];
  const latestScore = latestScoredInterview?.score ?? null;
  const previousScore = previousScoredInterview?.score ?? null;
  const scoreChange =
    latestScore !== null && previousScore !== null
      ? latestScore - previousScore
      : null;
  const latestFeedbackInterview = [...chronologicalInterviews]
    .reverse()
    .find((interview) => hasFeedback(interview.feedback));
  const recentInterviews = chronologicalInterviews
    .slice(-5)
    .reverse()
    .map((interview) => ({
      _id: String(interview._id),
      role: interview.role,
      status: interview.status,
      overallScore: interviewScore(interview),
      totalQuestions: interview.totalQuestions,
      createdAt: interview.createdAt,
      completedAt: completionDate(interview),
      date: completionDate(interview),
      hasFeedback: hasFeedback(interview.feedback),
    }));
  const skillAnalytics = skillCategories
    .map(([key, label]) => {
      const scores = chronologicalInterviews
        .map((interview) => scoreFrom(interview.feedback?.categoryScores?.[key]?.score))
        .filter((score) => score !== null);

      return scores.length
        ? {
            key,
            label,
            score: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
            sampleSize: scores.length,
          }
        : null;
    })
    .filter(Boolean);

  return {
    totalSessions,
    completedInterviews: chronologicalInterviews.length,
    scoredCount: scoredInterviews.length,
    averageScore,
    latestScore,
    previousScore,
    scoreChange,
    scoreTrend:
      scoreChange === null
        ? null
        : scoreChange > 0
        ? 'up'
        : scoreChange < 0
        ? 'down'
        : 'steady',
    performanceHistory,
    recentInterviews,
    skillAnalytics,
    strengths: feedbackItems(latestFeedbackInterview?.feedback?.strengths).slice(0, 4),
    areasOfImprovement: feedbackItems(
      latestFeedbackInterview?.feedback?.areasOfImprovement
    ).slice(0, 4),
  };
};

export const getDashboardAnalytics = async (userId) => {
  const [totalSessions, completedInterviews] = await Promise.all([
    Interview.countDocuments({ userId }),
    Interview.find({ userId, status: 'completed' })
      .sort({ completedAt: 1, updatedAt: 1, _id: 1 })
      .select(
        'role status overallScore totalQuestions createdAt updatedAt completedAt feedback'
      )
      .lean(),
  ]);

  return buildDashboardAnalytics(completedInterviews, totalSessions);
};

export const getUserHistory = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const [entries, totalEntries] = await Promise.all([
    Interview.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('role status overallScore totalQuestions createdAt'),

    Interview.countDocuments({ userId }),
  ]);

  return {
    entries,
    totalEntries,
    totalPages: Math.ceil(totalEntries / limit),
    currentPage: page,
  };
};

export const getHistoryEntry = async (entryId, userId) => {
  const id = requireInterviewId(entryId);
  const entry = await Interview.findOne({ _id: id, userId }).select('-__v');
  if (!entry) throw notFoundError();
  return entry;
};

export const deleteHistoryEntry = async (entryId, userId) => {
  const id = requireInterviewId(entryId);
  const entry = await Interview.findOneAndDelete({ _id: id, userId });
  if (!entry) throw notFoundError();
  return entry;
};

export const clearUserHistory = async (userId) => {
  const result = await Interview.deleteMany({ userId });
  return { deletedCount: result.deletedCount };
};