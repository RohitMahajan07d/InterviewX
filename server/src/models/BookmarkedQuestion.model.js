import mongoose from 'mongoose';

const bookmarkedQuestionSchema = new mongoose.Schema(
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
    isBookmarked: {
      type: Boolean,
      default: true,
    },
    practicedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

bookmarkedQuestionSchema.index({ userId: 1, questionId: 1 }, { unique: true });
bookmarkedQuestionSchema.index({ userId: 1, isBookmarked: 1, updatedAt: -1 });

const BookmarkedQuestion = mongoose.model(
  'BookmarkedQuestion',
  bookmarkedQuestionSchema
);

export default BookmarkedQuestion;
