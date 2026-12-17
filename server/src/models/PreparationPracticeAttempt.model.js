import mongoose from 'mongoose';
import { QUESTION_CATEGORIES } from '../constants/companyPreparation.js';

const preparationPracticeAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewQuestion',
      required: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UserPreparationPlan',
      default: null,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    attemptId: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 64,
    },
    category: {
      type: String,
      required: true,
      enum: QUESTION_CATEGORIES,
    },
    result: {
      type: String,
      required: true,
      enum: ['correct', 'incorrect'],
    },
    gradingMethod: {
      type: String,
      enum: ['self_assessed'],
      default: 'self_assessed',
      immutable: true,
    },
    durationSeconds: {
      type: Number,
      required: true,
      min: 1,
      max: 14400,
      validate: Number.isInteger,
    },
    attemptedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true }
);

preparationPracticeAttemptSchema.pre('validate', function validatePlanReference() {
  if (Boolean(this.planId) !== Boolean(this.taskId)) {
    this.invalidate('taskId', 'Plan and task references must be provided together.');
  }
});

preparationPracticeAttemptSchema.index(
  { userId: 1, attemptId: 1 },
  { unique: true }
);
preparationPracticeAttemptSchema.index({ userId: 1, attemptedAt: -1 });
preparationPracticeAttemptSchema.index({ userId: 1, category: 1, attemptedAt: -1 });
preparationPracticeAttemptSchema.index({ userId: 1, planId: 1, taskId: 1 });

const PreparationPracticeAttempt = mongoose.model(
  'PreparationPracticeAttempt',
  preparationPracticeAttemptSchema
);

export default PreparationPracticeAttempt;
