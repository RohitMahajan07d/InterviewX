export const QUESTION_CATEGORY_LABELS = {
  data_structures_algorithms: 'Data Structures & Algorithms',
  programming_coding: 'Programming & Coding',
  dbms: 'DBMS',
  operating_systems: 'Operating Systems',
  computer_networks: 'Computer Networks',
  object_oriented_programming: 'Object-Oriented Programming',
  sql: 'SQL',
  java: 'Java',
  python: 'Python',
  javascript: 'JavaScript',
  aptitude_logical_reasoning: 'Aptitude & Logical Reasoning',
  hr_behavioral: 'HR & Behavioral',
};

export const INTERVIEW_ROUND_LABELS = {
  phone_screen: 'Phone screen',
  online_assessment: 'Online assessment',
  technical: 'Technical',
  system_design: 'System design',
  behavioral: 'Behavioral',
  hr: 'HR',
  onsite: 'Onsite',
  other: 'Other',
};

export const QUESTION_PROVENANCE_LABELS = {
  verified_candidate_report: 'Verified candidate-reported',
  curated_practice: 'Curated practice',
  ai_generated_practice: 'AI-generated practice',
};

export const DIFFICULTY_LABELS = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export const COMPANY_LIBRARY_JOB_ROLES = [
  'Software Developer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Python Developer',
  'Java Developer',
  'Data Analyst',
];

export const COMPANY_LIBRARY_CATEGORY_OPTIONS = [
  { value: 'data_structures_algorithms', label: 'DSA' },
  { value: 'programming_coding', label: 'Programming' },
  { value: 'dbms', label: 'DBMS' },
  { value: 'operating_systems', label: 'Operating Systems' },
  { value: 'computer_networks', label: 'Computer Networks' },
  { value: 'object_oriented_programming', label: 'OOP' },
  { value: 'sql', label: 'SQL' },
  { value: 'aptitude_logical_reasoning', label: 'Aptitude' },
  { value: 'hr_behavioral', label: 'HR & Behavioral' },
];

export const COMPANY_LIBRARY_ROUND_OPTIONS = [
  { value: 'online_assessment', apiValue: 'online_assessment', label: 'Online Assessment' },
  { value: 'technical_round', apiValue: 'technical', label: 'Technical Round' },
  { value: 'coding_round', apiValue: 'technical', label: 'Coding Round' },
  { value: 'technical_hr', apiValue: 'other', label: 'Technical + HR' },
  { value: 'hr_round', apiValue: 'hr', label: 'HR Round' },
];

export const COMPANY_LIBRARY_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
];

export const VERIFICATION_STATUS_LABELS = {
  verified: 'Verified',
  not_applicable: 'Verification not applicable',
  pending: 'Pending verification',
  rejected: 'Rejected',
};

export const getRequestErrorMessage = (error) => {
  const status = error.response?.status;
  if (status === 401) return 'Your session may have expired. Please sign in again.';
  if (status === 403) return 'You do not have permission to access this content.';
  if (status === 404) return 'This content is no longer available.';
  if (status >= 500) return 'The service is temporarily unavailable. Please try again.';
  return error.response?.data?.message || 'Something went wrong. Please try again.';
};
