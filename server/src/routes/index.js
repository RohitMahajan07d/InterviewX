import { Router } from 'express';
import authRoutes from './auth.routes.js';
import resumeRoutes from './resume.routes.js';
import interviewRoutes from './interview.routes.js';
import historyRoutes from './history.routes.js';
import companyPreparationRoutes from './companyPreparation.routes.js';
import preparationPlanRoutes from './preparationPlan.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/resume', resumeRoutes);
router.use('/interview', interviewRoutes);
router.use('/history', historyRoutes);
router.use('/', preparationPlanRoutes);
router.use('/', companyPreparationRoutes);

export default router;