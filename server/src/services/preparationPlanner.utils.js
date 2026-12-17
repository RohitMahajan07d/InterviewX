const ROADMAP_FIELDS = new Set([
  'title',
  'roadmap',
  'importantTopics',
  'technologyRoadmap',
  'dailyTasks',
]);

const TASK_FIELDS = new Set([
  'day',
  'title',
  'description',
  'taskType',
  'technology',
  'topics',
  'topicExplanation',
  'estimatedHours',
]);

const TECHNOLOGY_FIELDS = new Set([
  'technology',
  'learningObjectives',
  'topics',
]);

const TECHNOLOGY_TOPIC_FIELDS = new Set([
  'name',
  'subtopics',
  'learningObjectives',
  'order',
  'estimatedHours',
  'practicalActivities',
  'revisionMilestones',
]);

const PREPARATION_TASK_TYPES = ['topic_study', 'revision'];

const isText = (value, min, max) =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;

const rejectUnexpectedFields = (value, allowed, label) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  const unexpected = Object.keys(value).find((key) => !allowed.has(key));
  if (unexpected) throw new Error(`${label} contains an unsupported field.`);
};

const normalizeArrayOfText = (value, label, minItems, maxItems, maxLength) => {
  if (
    !Array.isArray(value) ||
    value.length < minItems ||
    value.length > maxItems ||
    value.some((entry) => !isText(entry, 1, maxLength))
  ) {
    throw new Error(`${label} is incomplete or invalid.`);
  }
  return value.map((entry) => entry.trim());
};

export const parseRoadmapJson = (text) => {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new Error('The AI returned an empty roadmap.');
  }

  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error('The AI returned malformed roadmap JSON.');
  }
};

export const getRoadmapValidationCode = (error) => {
  const message = typeof error?.message === 'string' ? error.message : '';
  if (message.includes('unsupported field')) return 'unsupported_field';
  if (message.includes('technology roadmap')) return 'technology_roadmap_invalid';
  if (message.includes('schedule') || message.includes('every preparation day')) {
    return 'daily_schedule_incomplete';
  }
  if (message.includes('estimated study hours') || message.includes('daily study time')) {
    return 'daily_hours_exceeded';
  }
  if (message.includes('duplicate')) return 'duplicate_roadmap_item';
  if (message.includes('invalid task')) return 'invalid_task_fields';
  if (message.includes('incomplete or invalid')) return 'invalid_list_fields';
  return 'invalid_roadmap';
};

export const validateRoadmapDraft = (
  draft,
  { durationDays, dailyStudyHours, selectedTechnologies }
) => {
  rejectUnexpectedFields(draft, ROADMAP_FIELDS, 'Roadmap');
  if (!isText(draft.title, 3, 160) || !isText(draft.roadmap, 20, 20000)) {
    throw new Error('The roadmap title or summary is incomplete.');
  }
  const importantTopics = normalizeArrayOfText(
    draft.importantTopics,
    'Important topics',
    3,
    20,
    200
  );

  if (
    !Array.isArray(selectedTechnologies) ||
    selectedTechnologies.length < 1 ||
    selectedTechnologies.length > 7 ||
    !Array.isArray(draft.technologyRoadmap) ||
    draft.technologyRoadmap.length !== selectedTechnologies.length
  ) {
    throw new Error('The technology roadmap must cover every selected technology.');
  }

  const normalizeKey = (value) => value.trim().toLocaleLowerCase('en-US');
  const selectedByKey = new Map(
    selectedTechnologies.map((technology) => [normalizeKey(technology), technology])
  );
  if (selectedByKey.size !== selectedTechnologies.length) {
    throw new Error('The selected technologies contain duplicates.');
  }
  const technologyRoadmap = [];
  const topicNamesByTechnology = new Map();
  for (const [index, item] of draft.technologyRoadmap.entries()) {
    rejectUnexpectedFields(item, TECHNOLOGY_FIELDS, `Technology ${index + 1}`);
    const technology = typeof item.technology === 'string' ? item.technology.trim() : '';
    const canonicalTechnology = selectedByKey.get(normalizeKey(technology));
    if (!canonicalTechnology || topicNamesByTechnology.has(normalizeKey(canonicalTechnology))) {
      throw new Error('The technology roadmap contains an unsupported or duplicate technology.');
    }
    const learningObjectives = normalizeArrayOfText(
      item.learningObjectives,
      `Technology ${index + 1} learning objectives`,
      1,
      6,
      400
    );
    if (!Array.isArray(item.topics) || item.topics.length < 3 || item.topics.length > 10) {
      throw new Error(`Technology ${index + 1} has an incomplete technology roadmap.`);
    }

    const topicNames = new Set();
    const topics = item.topics.map((topic, topicIndex) => {
      rejectUnexpectedFields(topic, TECHNOLOGY_TOPIC_FIELDS, `Topic ${topicIndex + 1}`);
      if (
        !isText(topic.name, 2, 120) ||
        !Number.isInteger(topic.order) ||
        topic.order < 1 ||
        topic.order > item.topics.length ||
        !Number.isFinite(topic.estimatedHours) ||
        topic.estimatedHours <= 0 ||
        topic.estimatedHours > durationDays * dailyStudyHours
      ) {
        throw new Error(`Technology ${index + 1} has an invalid technology roadmap topic.`);
      }
      const nameKey = normalizeKey(topic.name);
      if (topicNames.has(nameKey)) {
        throw new Error('The technology roadmap contains duplicate topics.');
      }
      topicNames.add(nameKey);
      return {
        name: topic.name.trim(),
        subtopics: normalizeArrayOfText(topic.subtopics, 'Subtopics', 1, 8, 160),
        learningObjectives: normalizeArrayOfText(
          topic.learningObjectives,
          'Topic learning objectives',
          1,
          5,
          400
        ),
        order: topic.order,
        estimatedHours: topic.estimatedHours,
        practicalActivities: normalizeArrayOfText(
          topic.practicalActivities,
          'Practical activities',
          1,
          5,
          500
        ),
        revisionMilestones: normalizeArrayOfText(
          topic.revisionMilestones,
          'Revision milestones',
          1,
          4,
          400
        ),
      };
    });
    if (new Set(topics.map((topic) => topic.order)).size !== topics.length) {
      throw new Error('The technology roadmap has duplicate topic order values.');
    }
    topics.sort((left, right) => left.order - right.order);
    topicNamesByTechnology.set(normalizeKey(canonicalTechnology), topicNames);
    technologyRoadmap.push({
      technology: canonicalTechnology,
      learningObjectives,
      topics,
    });
  }

  const scheduleUnit = durationDays >= 30 ? 'weekly' : 'daily';
  const scheduleDays =
    scheduleUnit === 'weekly'
      ? Array.from({ length: Math.ceil(durationDays / 7) }, (_, index) => index * 7 + 1)
      : Array.from({ length: durationDays }, (_, index) => index + 1);
  const allowedScheduleDays = new Set(scheduleDays);
  const availableHoursPerPeriod = dailyStudyHours * (scheduleUnit === 'weekly' ? 7 : 1);
  if (!Array.isArray(draft.dailyTasks) || draft.dailyTasks.length !== scheduleDays.length) {
    throw new Error(`The ${scheduleUnit} schedule must contain one task for every preparation period.`);
  }

  const daysWithTasks = new Set();
  const hoursByDay = new Map();
  const taskFingerprints = new Set();
  const scheduledTechnologies = new Set();
  const dailyTasks = draft.dailyTasks.map((task, index) => {
    rejectUnexpectedFields(task, TASK_FIELDS, `Task ${index + 1}`);
    const technologyKey =
      typeof task.technology === 'string' ? normalizeKey(task.technology) : '';
    const canonicalTechnology = selectedByKey.get(technologyKey);
    const allowedTopics = topicNamesByTechnology.get(technologyKey);
    if (
      !Number.isInteger(task.day) ||
      task.day < 1 ||
      task.day > durationDays ||
      !allowedScheduleDays.has(task.day) ||
      !isText(task.title, 3, 240) ||
      !isText(task.description, 3, 5000) ||
      !PREPARATION_TASK_TYPES.includes(task.taskType) ||
      !canonicalTechnology ||
      !Number.isFinite(task.estimatedHours) ||
      task.estimatedHours < 0.25 ||
      task.estimatedHours > availableHoursPerPeriod
    ) {
      throw new Error(`Task ${index + 1} has invalid fields.`);
    }
    const topics = normalizeArrayOfText(task.topics, `Task ${index + 1} topics`, 1, 8, 120);
    if (
      !allowedTopics ||
      topics.some((topic) => !allowedTopics.has(normalizeKey(topic))) ||
      !isText(task.topicExplanation, 20, 1200)
    ) {
      throw new Error(`Task ${index + 1} references an invalid topic or explanation.`);
    }

    const fingerprint = `${task.day}:${task.title.trim().toLocaleLowerCase('en-US')}`;
    if (taskFingerprints.has(fingerprint)) {
      throw new Error(`The daily schedule contains a duplicate task on day ${task.day}.`);
    }
    taskFingerprints.add(fingerprint);
    daysWithTasks.add(task.day);
    hoursByDay.set(task.day, (hoursByDay.get(task.day) || 0) + task.estimatedHours);
    scheduledTechnologies.add(technologyKey);

    return {
      day: task.day,
      title: task.title.trim(),
      description: task.description.trim(),
      taskType: task.taskType,
      technology: canonicalTechnology,
      topics,
      topicExplanation: task.topicExplanation.trim(),
      estimatedHours: task.estimatedHours,
    };
  });

  if (
    daysWithTasks.size !== scheduleDays.length ||
    scheduleDays.some((day) => !daysWithTasks.has(day)) ||
    selectedTechnologies.some((technology) => !scheduledTechnologies.has(normalizeKey(technology)))
  ) {
    throw new Error(`The ${scheduleUnit} schedule must cover every period and selected technology.`);
  }
  for (const [day, hours] of hoursByDay) {
    if (hours > availableHoursPerPeriod) {
      throw new Error(`Schedule period ${day} exceeds the selected study time.`);
    }
  }

  return {
    title: draft.title.trim(),
    roadmap: draft.roadmap.trim(),
    importantTopics,
    technologyRoadmap,
    dailyTasks,
  };
};

const RETRYABLE_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_SOCKET',
]);

export const isRetryableGeminiError = (error) =>
  (Number.isInteger(error?.statusCode) && error.statusCode >= 500) ||
  RETRYABLE_NETWORK_CODES.has(error?.code);

export const generateWithRetries = async (
  generate,
  prompt,
  generationConfig,
  { maxAttempts = 3, timeoutMs = 25000, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}
) => {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await generate(prompt, {
        ...generationConfig,
        abortSignal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (attempt === maxAttempts || !isRetryableGeminiError(error)) throw error;
      const backoffMs = Math.min(250 * (2 ** (attempt - 1)), 2000);
      await sleep(backoffMs + Math.floor(Math.random() * 100));
    }
  }

  throw new Error('Gemini request attempts were exhausted.');
};
