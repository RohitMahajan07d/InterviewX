import mongoose from 'mongoose';
import {
  DIFFICULTY_LEVELS,
  PLAN_DURATIONS_DAYS,
  PLAN_JOB_ROLES,
  PLAN_SKILL_LEVELS,
  PREPARATION_TASK_TYPES,
  QUESTION_CATEGORIES,
} from '../constants/companyPreparation.js';

const practiceQuestionSchema = new mongoose.Schema(
  {
    prompt: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: QUESTION_CATEGORIES,
      default: 'programming_coding',
    },
    difficulty: {
      type: String,
      enum: DIFFICULTY_LEVELS,
      default: 'medium',
    },
    language: {
      type: String,
      trim: true,
      default: '',
      maxlength: 64,
    },
    provenance: {
      type: String,
      enum: ['ai_generated_practice'],
      default: 'ai_generated_practice',
      immutable: true,
    },
  },
  { timestamps: false }
);

const technologyTopicSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    subtopics: {
      type: [{ type: String, trim: true, maxlength: 160 }],
      required: true,
    },
    learningObjectives: {
      type: [{ type: String, trim: true, maxlength: 400 }],
      required: true,
    },
    order: { type: Number, required: true, min: 1, validate: Number.isInteger },
    estimatedHours: { type: Number, required: true, min: 0.1, max: 480 },
    practicalActivities: {
      type: [{ type: String, trim: true, maxlength: 500 }],
      required: true,
    },
    revisionMilestones: {
      type: [{ type: String, trim: true, maxlength: 400 }],
      required: true,
    },
  },
  { _id: false }
);

const technologyRoadmapSchema = new mongoose.Schema(
  {
    technology: { type: String, required: true, trim: true, maxlength: 80 },
    learningObjectives: {
      type: [{ type: String, trim: true, maxlength: 400 }],
      required: true,
    },
    topics: { type: [technologyTopicSchema], required: true },
  },
  { _id: false }
);

const preparationPreferencesSchema = new mongoose.Schema(
  {
    companySlug: {
      type: String,
      required: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    jobRole: { type: String, required: true, enum: PLAN_JOB_ROLES },
    currentSkillLevel: { type: String, required: true, enum: PLAN_SKILL_LEVELS },
    preparationDurationDays: { type: Number, required: true, enum: PLAN_DURATIONS_DAYS },
    dailyStudyHours: { type: Number, required: true, min: 0.5, max: 8 },
    preferredProgrammingLanguage: { type: String, required: true, trim: true, maxlength: 64 },
    selectedTechnologies: {
      type: [{ type: String, trim: true, minlength: 1, maxlength: 80 }],
      required: true,
      validate: (technologies) => technologies.length >= 1 && technologies.length <= 7,
    },
  },
  { _id: false }
);

const completedTopicSchema = new mongoose.Schema(
  {
    technology: { type: String, required: true, trim: true, maxlength: 80 },
    topic: { type: String, required: true, trim: true, maxlength: 120 },
  },
  { _id: false }
);

const dailyPreparationTaskSchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 240,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 5000,
    },
    taskType: {
      type: String,
      required: true,
      enum: PREPARATION_TASK_TYPES,
    },
    technology: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    category: {
      type: String,
      enum: QUESTION_CATEGORIES,
      default: null,
    },
    topics: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
    topicExplanation: {
      type: String,
      trim: true,
      default: '',
      maxlength: 10000,
    },
    practiceQuestions: {
      type: [practiceQuestionSchema],
      default: [],
    },
    questionIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'InterviewQuestion' }],
      default: [],
    },
    estimatedHours: {
      type: Number,
      required: true,
      min: 0,
      max: 60,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

dailyPreparationTaskSchema.pre('validate', function setCompletionTimestamp() {
  if (this.status === 'in_progress' && !this.startedAt) {
    this.startedAt = new Date();
  }
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
  }
  if (this.status === 'pending') {
    this.completedAt = null;
    this.startedAt = null;
  }
  if (this.status === 'in_progress') {
    this.completedAt = null;
  }
});

const userPreparationPlanSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160,
      default: 'Company preparation plan',
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    jobRole: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    currentSkillLevel: {
      type: String,
      required: true,
      enum: PLAN_SKILL_LEVELS,
    },
    preparationDurationDays: {
      type: Number,
      required: true,
      enum: PLAN_DURATIONS_DAYS,
    },
    scheduleUnit: {
      type: String,
      enum: ['daily', 'weekly'],
      default: 'daily',
    },
    dailyStudyHours: {
      type: Number,
      required: true,
      min: 0.25,
      max: 24,
    },
    preferredProgrammingLanguage: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 64,
    },
    selectedTechnologies: {
      type: [{ type: String, trim: true, minlength: 1, maxlength: 80 }],
      default: [],
      validate: (technologies) => technologies.length <= 7,
    },
    savedPreferences: {
      type: preparationPreferencesSchema,
      default: null,
    },
    technologyRoadmap: {
      type: [technologyRoadmapSchema],
      default: [],
    },
    completedTopics: {
      type: [completedTopicSchema],
      default: [],
    },
    roadmap: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 20000,
    },
    importantTopics: {
      type: [{ type: String, trim: true, maxlength: 200 }],
      default: [],
    },
    finalAssessmentCriteria: {
      type: [{ type: String, trim: true, maxlength: 500 }],
      default: [],
    },
    dailyTasks: {
      type: [dailyPreparationTaskSchema],
      required: true,
      validate: {
        validator: (tasks) => Array.isArray(tasks) && tasks.length > 0,
        message: 'A preparation plan must contain at least one daily task.',
      },
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'archived'],
      default: 'active',
    },
    planVersion: {
      type: Number,
      default: 1,
      min: 1,
      validate: Number.isInteger,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

userPreparationPlanSchema.pre('validate', function validateDailyTasks() {
  if (!Array.isArray(this.dailyTasks)) return;

  const hoursByDay = new Map();
  const taskFingerprints = new Set();
  for (const task of this.dailyTasks) {
    if (task.day > this.preparationDurationDays) {
      task.invalidate(
        'day',
        'Task day cannot exceed the preparation plan duration.'
      );
    }

    if (typeof task.title === 'string') {
      const fingerprint = `${task.day}:${task.title.trim().toLocaleLowerCase('en-US')}`;
      if (taskFingerprints.has(fingerprint)) {
        task.invalidate('title', 'A plan cannot contain duplicate tasks on the same day.');
      }
      taskFingerprints.add(fingerprint);
    }

    hoursByDay.set(
      task.day,
      (hoursByDay.get(task.day) || 0) + (task.estimatedHours || 0)
    );
  }

  for (const [day, hours] of hoursByDay) {
    const availableHours =
      this.scheduleUnit === 'weekly'
        ? this.dailyStudyHours * 7
        : this.dailyStudyHours;
    if (hours > availableHours) {
      this.invalidate(
        'dailyTasks',
        `Estimated study hours for schedule period ${day} exceed the user's availability.`
      );
    }
  }
});

userPreparationPlanSchema.index({ userId: 1, status: 1, updatedAt: -1 });
userPreparationPlanSchema.index({ userId: 1, createdAt: -1 });
userPreparationPlanSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);

const UserPreparationPlan = mongoose.model(
  'UserPreparationPlan',
  userPreparationPlanSchema
);

export default UserPreparationPlan;
