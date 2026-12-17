import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL_NAME = "gemini-2.5-flash";
const SAFE_CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,63}$/;

const isHttpStatus = (value) =>
  Number.isInteger(value) && value >= 100 && value <= 599;

const normalizeCode = (value) =>
  typeof value === "string" && SAFE_CODE_PATTERN.test(value) ? value : null;

const getProviderPayload = (error) => {
  if (typeof error?.message !== "string") return null;
  try {
    const payload = JSON.parse(error.message);
    return payload?.error || payload;
  } catch {
    return null;
  }
};

export const getGeminiErrorMetadata = (error) => {
  const providerPayload = getProviderPayload(error);
  const httpStatus = [
    error?.status,
    error?.statusCode,
    providerPayload?.code,
    providerPayload?.statusCode,
  ].find(isHttpStatus);
  const providerCode = [
    error?.providerCode,
    providerPayload?.status,
    providerPayload?.reason,
    typeof providerPayload?.code === "string" ? providerPayload.code : null,
  ]
    .map(normalizeCode)
    .find(Boolean);

  return {
    httpStatus: httpStatus || null,
    providerCode: providerCode || null,
  };
};

const generateContent = async (prompt, requestConfig) => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      ...(requestConfig ? { config: requestConfig } : {}),
    });

    return response.text;
  } catch (error) {
    const metadata = getGeminiErrorMetadata(error);
    const apiError = new Error("Gemini API request failed.");
    if (metadata.httpStatus) {
      apiError.statusCode = metadata.httpStatus;
    }
    if (metadata.providerCode) {
      apiError.providerCode = metadata.providerCode;
    }
    const errorCode = normalizeCode(error?.code);
    if (errorCode) {
      apiError.code = errorCode;
    } else if (error?.name === "AbortError" || error?.name === "TimeoutError") {
      apiError.code = 'ETIMEDOUT';
    }
    throw apiError;
  }
};

export { generateContent };