import { Router } from 'express';
import authenticate from '../middleware/auth.middleware.js';
import { createUserRateLimiter } from '../middleware/rateLimit.middleware.js';
import {
  completeTask,
  createPlan,
  getCurrentPlan,
  getPlan,
  getPreparationPerformance,
  getProgress,
  getReadiness,
  getRecommendations,
  getTask,
  getTasks,
  getTopics,
  listPlans,
  recordPracticeAttempt,
  regeneratePlan,
  savePlanPreferences,
} from '../controllers/preparationPlan.controller.js';

const router = Router();
const planGenerationLimiter = createUserRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 4,
  message: 'Too many roadmap generations. Please wait before trying again.',
});
const recommendationLimiter = createUserRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 8,
});

router.get('/preparation-plans/current', authenticate, getCurrentPlan);
router.get('/preparation-performance', authenticate, getPreparationPerformance);
router.get('/preparation-plans', authenticate, listPlans);
router.post('/preparation-plans', authenticate, planGenerationLimiter, createPlan);
router.get('/preparation-plans/:planId', authenticate, getPlan);
router.patch('/preparation-plans/:planId/preferences', authenticate, savePlanPreferences);
router.post('/preparation-plans/:planId/regenerate', authenticate, planGenerationLimiter, regeneratePlan);
router.get('/preparation-plans/:planId/tasks', authenticate, getTasks);
router.get('/preparation-plans/:planId/tasks/:taskId', authenticate, getTask);
router.patch('/preparation-plans/:planId/tasks/:taskId', authenticate, completeTask);
router.get('/preparation-plans/:planId/progress', authenticate, getProgress);
router.get('/preparation-plans/:planId/readiness', authenticate, getReadiness);
router.get('/preparation-plans/:planId/recommendations', authenticate, recommendationLimiter, getRecommendations);
router.get('/preparation-topics', authenticate, getTopics);
router.post('/questions/:id/practice-attempts', authenticate, recordPracticeAttempt);

export default router;
