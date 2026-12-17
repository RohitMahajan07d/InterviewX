const DEFAULT_DEVELOPMENT_API_BASE_URL = 'http://localhost:5000/api';

export const normalizeApiBaseURL = (configuredURL, isProduction = false) => {
  const baseURL =
    typeof configuredURL === 'string' && configuredURL.trim()
      ? configuredURL.trim().replace(/\/+$/, '')
      : isProduction
        ? ''
        : DEFAULT_DEVELOPMENT_API_BASE_URL;
  if (!baseURL) return '/api';
  const withoutApiSuffix = baseURL.replace(/(?:\/api)+$/i, '');

  return `${withoutApiSuffix}/api`;
};
