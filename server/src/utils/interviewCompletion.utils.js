export const ensureInterviewCompleted = (interview) => {
  if (interview.status !== 'completed') {
    const error = new Error('Interview must be completed before feedback can be generated.');
    error.statusCode = 409;
    throw error;
  }
};
