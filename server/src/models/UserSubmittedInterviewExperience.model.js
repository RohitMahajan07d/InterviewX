import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { INTERVIEW_ROUNDS, QUESTION_CATEGORIES } from '../constants/companyPreparation.js';

const userSubmittedInterviewExperienceSchema = new mongoose.Schema(
  {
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
    interviewRound: {
      type: String,
      required: true,
      enum: INTERVIEW_ROUNDS,
    },
    category: {
      type: String,
      enum: QUESTION_CATEGORIES,
      default: null,
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    sourceReference: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    experienceText: {
      type: String,
      required: true,
      trim: true,
      minlength: 30,
      maxlength: 20000,
    },
    questionsAsked: {
      type: [{ type: String, trim: true, minlength: 5, maxlength: 5000 }],
      default: [],
    },
    moderationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewerNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    submissionFingerprint: {
      type: String,
      required: true,
      select: false,
    },
  },
  { timestamps: true }
);

userSubmittedInterviewExperienceSchema.pre(
  'validate',
  function fingerprintSubmission() {
    if (!this.userId || !this.companyName || !this.jobRole || !this.experienceText) {
      return;
    }

    const fingerprintInput = [
      this.companyName,
      this.jobRole,
      this.interviewRound,
      this.experienceText,
    ]
      .map((value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' '))
      .join('\n');

    this.submissionFingerprint = createHash('sha256')
      .update(`${this.userId}\n${fingerprintInput}`)
      .digest('hex');
  }
);

userSubmittedInterviewExperienceSchema.pre(
  'validate',
  function validateModerationState() {
    if (
      this.moderationStatus === 'pending' &&
      (this.reviewedBy || this.reviewedAt)
    ) {
      this.invalidate(
        'reviewedAt',
        'Pending submissions cannot have reviewer metadata.'
      );
    }

    if (
      this.moderationStatus !== 'pending' &&
      (!this.reviewedBy || !this.reviewedAt)
    ) {
      this.invalidate(
        'reviewedBy',
        'Reviewed submissions must include a reviewer and review date.'
      );
    }
  }
);

userSubmittedInterviewExperienceSchema.index(
  { userId: 1, submissionFingerprint: 1 },
  { unique: true }
);
userSubmittedInterviewExperienceSchema.index({
  moderationStatus: 1,
  createdAt: 1,
});
userSubmittedInterviewExperienceSchema.index({
  companyId: 1,
  jobRole: 1,
  createdAt: -1,
});

const UserSubmittedInterviewExperience = mongoose.model(
  'UserSubmittedInterviewExperience',
  userSubmittedInterviewExperienceSchema
);

export default UserSubmittedInterviewExperience;
