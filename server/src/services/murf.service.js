const MURF_BASE_URL = 'https://global.api.murf.ai/v1/speech/stream';
const MURF_VOICE_ID = 'en-US-natalie';
const MURF_LOCALE = 'en-US';
const MAX_ERROR_BODY_LENGTH = 2000;
const SENSITIVE_RESPONSE_FIELDS = new Set([
  'accesstoken',
  'apikey',
  'authorization',
  'content',
  'input',
  'inputtext',
  'password',
  'prompt',
  'prompttext',
  'refreshtoken',
  'secret',
  'text',
  'token',
  'transcript',
  'userdata',
  'userinput',
  'userprompt',
  'usertext',
]);

const redactSensitiveValues = (value, sensitiveValues) => {
  let sanitizedValue = value;

  for (const sensitiveValue of sensitiveValues) {
    if (sensitiveValue) {
      sanitizedValue = sanitizedValue.split(sensitiveValue).join('[REDACTED]');
    }
  }

  return sanitizedValue
    .replace(
      /("(?:api[-_ ]?key|authorization|access[_-]?token|refresh[_-]?token|token|secret|password)"\s*:\s*")[^"]*(")/gi,
      '$1[REDACTED]$2'
    )
    .replace(
      /((?:api[-_ ]?key|authorization|access[_-]?token|refresh[_-]?token|token|secret|password)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
      '$1[REDACTED]'
    );
};

const sanitizeResponseValue = (value, key, sensitiveValues) => {
  const normalizedKey = key.toLowerCase().replace(/[-_]/g, '');
  if (SENSITIVE_RESPONSE_FIELDS.has(normalizedKey)) {
    return '[REDACTED]';
  }

  if (typeof value === 'string') {
    return redactSensitiveValues(value, sensitiveValues);
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeResponseValue(item, '', sensitiveValues));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([field, fieldValue]) => [
        field,
        sanitizeResponseValue(fieldValue, field, sensitiveValues),
      ])
    );
  }

  return value;
};

const sanitizeMurfErrorBody = (body, requestText, userText) => {
  const sensitiveValues = [process.env.MURF_API_KEY, requestText, userText]
    .filter(Boolean)
    .flatMap((value) => [value, JSON.stringify(value).slice(1, -1)]);
  let sanitizedBody;

  try {
    sanitizedBody = JSON.stringify(sanitizeResponseValue(
      JSON.parse(body),
      '',
      sensitiveValues
    ));
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    sanitizedBody = redactSensitiveValues(body, sensitiveValues);
  }

  return sanitizedBody.slice(0, MAX_ERROR_BODY_LENGTH);
};

const logMurfErrorResponse = async (response, requestText, userText) => {
  let responseBody;
  try {
    responseBody = await response.text();
  } catch (error) {
    responseBody = '[Unable to read Murf error response body]';
    console.error('Failed to read Murf API error response body', {
      errorName: error.name || 'Error',
    });
  }

  console.error('Murf API request failed', {
    httpStatus: response.status,
    responseBody: sanitizeMurfErrorBody(responseBody, requestText, userText),
  });
};

export const streamAudio = async (text, res) => {
  try {
    const payload = {
      text: text,
      voiceId: MURF_VOICE_ID,
      model: 'FALCON',
      multiNativeLocale: MURF_LOCALE,
      sampleRate: 24000,
      format: 'MP3',
    };

    const headers = {
      'Content-Type': 'application/json',
      'api-key': process.env.MURF_API_KEY,
    };

    const response = await fetch(MURF_BASE_URL, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = new Error('Murf API request failed.');
      error.statusCode = response.status;
      await logMurfErrorResponse(response, payload.text, text);
      throw error;
    }

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Transfer-Encoding', 'chunked');

    const reader = response.body.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const base64Chunk = Buffer.from(value).toString('base64');
      res.write(base64Chunk + '\n');
    }

    res.end();
  } catch (error) {
    console.error('Murf audio stream failed', {
      errorName: error.name || 'Error',
      httpStatus: error.statusCode || null,
    });
    if (res.headersSent) {
      res.end();
      return;
    }
    throw new Error('Voice generation service is currently unavailable.');
  }
};

export const generateAudio = async (text) => {
  try {
    const payload = {
      text: `[pause 1s] ${text}`,
      voiceId: MURF_VOICE_ID,
      model: 'FALCON',
      multiNativeLocale: MURF_LOCALE,
      sampleRate: 24000,
      format: 'MP3',
    };

    const headers = {
      'Content-Type': 'application/json',
      'api-key': process.env.MURF_API_KEY,
    };

    const response = await fetch(MURF_BASE_URL, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = new Error('Murf API request failed.');
      error.statusCode = response.status;
      await logMurfErrorResponse(response, payload.text, text);
      throw error;
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString('base64');

    return base64Audio;
  } catch (error) {
    console.error('Murf audio generation failed', {
      errorName: error.name || 'Error',
      httpStatus: error.statusCode || null,
    });
    throw new Error('Voice generation service is currently unavailable.');
  }
};