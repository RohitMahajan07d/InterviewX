import mongoose from 'mongoose';
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_ROUNDS,
  QUESTION_CATEGORIES,
} from '../constants/companyPreparation.js';

const questionProvenance = [
  'verified_candidate_report',
  'curated_practice',
  'ai_generated_practice',
];

const verificationStatuses = ['pending', 'verified', 'rejected', 'not_applicable'];
const publicationStatuses = ['draft', 'published', 'archived'];

const interviewQuestionSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    sourceExperienceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UserSubmittedInterviewExperience',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 500,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 10000,
    },
    jobRole: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    interviewRound: {
      type: String,
      required: true,
      enum: INTERVIEW_ROUNDS,
    },
    category: {
      type: String,
      required: true,
      enum: QUESTION_CATEGORIES,
    },
    difficulty: {
      type: String,
      required: true,
      enum: DIFFICULTY_LEVELS,
    },
    reportedAt: {
      type: Date,
      default: null,
    },
    sourceReference: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    provenance: {
      type: String,
      required: true,
      enum: questionProvenance,
    },
    verificationStatus: {
      type: String,
      required: true,
      enum: verificationStatuses,
      default: 'not_applicable',
    },
    publicationStatus: {
      type: String,
      required: true,
      enum: publicationStatuses,
      default: 'draft',
    },
    answer: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30000,
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30000,
    },
    concepts: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
  },
  { timestamps: true }
);

interviewQuestionSchema.pre('validate', function validatePublicationProvenance() {
  if (
    this.provenance === 'ai_generated_practice' &&
    this.verificationStatus === 'verified'
  ) {
    this.invalidate(
      'verificationStatus',
      'AI-generated practice questions cannot be verified as company-reported questions.'
    );
  }

  if (
    this.provenance === 'verified_candidate_report' &&
    this.publicationStatus === 'published' &&
    this.verificationStatus !== 'verified'
  ) {
    this.invalidate(
      'publicationStatus',
      'Candidate-reported questions must be verified before publication.'
    );
  }

  if (
    this.provenance === 'verified_candidate_report' &&
    this.verificationStatus === 'verified' &&
    !this.sourceExperienceId &&
    !this.sourceReference
  ) {
    this.invalidate(
      'sourceReference',
      'A verified candidate-reported question must reference its source experience.'
    );
  }
});

interviewQuestionSchema.index({
  companyId: 1,
  publicationStatus: 1,
  category: 1,
  difficulty: 1,
  createdAt: -1,
});
interviewQuestionSchema.index({ jobRole: 1, interviewRound: 1 });
interviewQuestionSchema.index({
  title: 'text',
  description: 'text',
  answer: 'text',
  explanation: 'text',
  concepts: 'text',
});

const InterviewQuestion = mongoose.model(
  'InterviewQuestion',
  interviewQuestionSchema
);

export default InterviewQuestion;
