import { Router } from 'express';
import {
  startInterview,
  submitTextAnswer,
  submitVoiceAnswer,
  submitCode,
  endInterview,
  getInterview,
  transcribeOnly,
  speakText,
} from '../controllers/interview.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import { createUserRateLimiter } from '../middleware/rateLimit.middleware.js';
import { uploadAudio } from '../middleware/upload.middleware.js';

const router = Router();
const interviewGenerationLimiter = createUserRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 6,
  message: 'Too many interview-generation requests. Please wait before trying again.',
});
const answerLimiter = createUserRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 30,
});
const audioLimiter = createUserRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 20,
});
const speechLimiter = createUserRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 40,
});

router.use(authenticate);

router.post('/start', interviewGenerationLimiter, startInterview);
router.post('/transcribe', audioLimiter, uploadAudio, transcribeOnly);
router.post('/:id/answer', answerLimiter, submitTextAnswer);
router.post('/:id/answer-audio', audioLimiter, uploadAudio, submitVoiceAnswer);
router.post('/:id/code', answerLimiter, submitCode);
router.post('/:id/end', interviewGenerationLimiter, endInterview);
router.get('/:id', getInterview);
router.post('/:id/speak', speechLimiter, speakText);

export default router;