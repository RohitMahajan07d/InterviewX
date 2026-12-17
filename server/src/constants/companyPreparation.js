export const QUESTION_CATEGORIES = [
  'data_structures_algorithms',
  'programming_coding',
  'dbms',
  'operating_systems',
  'computer_networks',
  'object_oriented_programming',
  'sql',
  'java',
  'python',
  'javascript',
  'aptitude_logical_reasoning',
  'hr_behavioral',
];

export const INTERVIEW_ROUNDS = [
  'phone_screen',
  'online_assessment',
  'technical',
  'system_design',
  'behavioral',
  'hr',
  'onsite',
  'other',
];

export const DIFFICULTY_LEVELS = ['easy', 'medium', 'hard'];

export const PLAN_SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'];

export const PLAN_DURATIONS_DAYS = [7, 15, 30, 60];

export const PLAN_JOB_ROLES = [
  'Software Developer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Python Developer',
  'Java Developer',
  'Data Analyst',
];

export const PREPARATION_LANGUAGES = ['Python', 'Java', 'C++', 'JavaScript'];

export const PREPARATION_TASK_TYPES = [
  'topic_study',
  'coding_practice',
  'cs_revision',
  'aptitude',
  'hr_behavioral',
  'revision',
  'mock_checkpoint',
  'assessment',
];

export const createPublishedQuestionFilter = () => ({
  publicationStatus: 'published',
  $or: [
    {
      provenance: 'verified_candidate_report',
      verificationStatus: 'verified',
    },
    {
      provenance: 'curated_practice',
      verificationStatus: { $in: ['verified', 'not_applicable'] },
    },
    {
      provenance: 'ai_generated_practice',
      verificationStatus: 'not_applicable',
    },
  ],
});
