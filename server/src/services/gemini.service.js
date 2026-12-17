import {
  generateContent,
  getGeminiErrorMetadata,
} from '../config/gemini.config.js';

export const askGemini = async (prompt) => {
  try {
    const response = await generateContent(prompt);

    if (!response) {
      throw new Error('Gemini returned an empty response');
    }

    return response;
  } catch (error) {
    const metadata = getGeminiErrorMetadata(error);
    console.error('Gemini service request failed', {
      httpStatus: metadata.httpStatus,
      providerCode: metadata.providerCode,
    });
    const serviceError = new Error(
      'The AI service is currently unavailable. Please try again later.'
    );
    const upstreamStatus = error.statusCode;
    serviceError.statusCode =
      upstreamStatus === 429 || (upstreamStatus >= 500 && upstreamStatus <= 599)
        ? 503
        : 502;
    throw serviceError;
  }
};