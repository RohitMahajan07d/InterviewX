import { Router } from 'express';
import {
  createBookmark,
  deleteBookmark,
  getCompany,
  getQuestion,
  listBookmarks,
  listCompanies,
  listCompanyQuestions,
  markQuestionPracticed,
  submitExperience,
} from '../controllers/companyPreparation.controller.js';
import authenticate from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/companies', listCompanies);
router.get('/companies/:slug/questions', listCompanyQuestions);
router.get('/companies/:slug', getCompany);
router.get('/questions/:id', getQuestion);
router.get('/users/me/bookmarks', listBookmarks);
router.post('/questions/:id/bookmark', createBookmark);
router.delete('/questions/:id/bookmark', deleteBookmark);
router.patch('/questions/:id/practice', markQuestionPracticed);
router.post('/interview-experiences', submitExperience);

export default router;
