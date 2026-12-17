import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BsArrowClockwise,
  BsArrowRight,
  BsBarChart,
  BsBook,
  BsCalendarCheck,
  BsCheckCircleFill,
  BsChevronDown,
  BsClock,
  BsLightningChargeFill,
  BsPencilSquare,
  BsStars,
} from 'react-icons/bs';
import toast from 'react-hot-toast';
import { getCompanies } from '../../services/companyPreparationService.js';
import {
  completePreparationTask,
  createPreparationPlan,
  getCurrentPreparationPlan,
  getPreparationPlan,
  getPreparationPlans,
  getPreparationProgress,
  getPreparationReadiness,
  getPreparationTask,
  getPreparationTopics,
  regeneratePreparationPlan,
  savePreparationPlanPreferences,
  updatePreparationTask,
} from '../../services/preparationPlannerService.js';
import { QUESTION_CATEGORY_LABELS } from '../../constants/companyPreparation.js';
import { PREPARATION_TECHNOLOGY_SUGGESTIONS } from '../../constants/preparationTechnologies.js';
import './index.css';

const JOB_ROLES = [
  'Software Developer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Python Developer',
  'Java Developer',
  'Data Analyst',
];
const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'];
const PLAN_DURATIONS = [7, 15, 30, 60];
const LANGUAGES = ['Python', 'Java', 'C++', 'JavaScript'];
const INITIAL_PREFERENCES = {
  companySlug: '',
  jobRole: 'Software Developer',
  currentSkillLevel: 'beginner',
  preparationDurationDays: 7,
  dailyStudyHours: 2,
  preferredProgrammingLanguage: 'Python',
  selectedTechnologies: [],
};
const taskTypeLabels = {
  topic_study: 'Learn a topic',
  coding_practice: 'Legacy practice task',
  cs_revision: 'Computer science review',
  aptitude: 'Legacy practice task',
  hr_behavioral: 'Legacy practice task',
  revision: 'Review and apply',
  mock_checkpoint: 'Legacy practice task',
  assessment: 'Legacy practice task',
};
const readinessLabels = {
  not_enough_data: 'Not enough data',
  needs_improvement: 'Needs improvement',
  developing: 'Developing',
  good_preparation: 'Good preparation',
};

const getErrorMessage = (error) => {
  const status = error.response?.status;
  if (status === 401) return 'Your session expired. Sign in again to continue.';
  if (status === 403) return 'You do not have permission to access this preparation plan.';
  return error.response?.data?.message || 'Something went wrong. Please try again.';
};

const describeWorkspaceError = (error, hasPlanId) => {
  const status = error.response?.status;
  if (status === 400 && hasPlanId) {
    return {
      kind: 'invalid-plan',
      title: 'This preparation-plan link is invalid',
      message: 'Return to your planner to open a saved plan or create a new one.',
    };
  }
  if (status === 404 && hasPlanId) {
    return {
      kind: 'unavailable-plan',
      title: 'This saved plan is unavailable',
      message: 'It may have been removed or is no longer accessible. Your other saved plans are unchanged.',
    };
  }
  if (status === 404) {
    return {
      kind: 'service-unavailable',
      title: 'The preparation planner could not be reached',
      message: 'The planner endpoint was not found. Try again later or contact support.',
    };
  }
  return {
    kind: 'request-error',
    title: 'We couldn’t load your preparation workspace',
    message: getErrorMessage(error),
  };
};

const normalizePreferences = (preferences) => ({
  ...preferences,
  preparationDurationDays: Number(preferences.preparationDurationDays),
  dailyStudyHours: Number(preferences.dailyStudyHours),
});

const getPreferencesFromPlan = (plan) => {
  const saved = plan.savedPreferences || {};
  return {
    companySlug: saved.companySlug || plan.companyId?.slug || '',
    jobRole: saved.jobRole || plan.jobRole || INITIAL_PREFERENCES.jobRole,
    currentSkillLevel: saved.currentSkillLevel || plan.currentSkillLevel || 'beginner',
    preparationDurationDays:
      saved.preparationDurationDays || plan.preparationDurationDays || 7,
    dailyStudyHours: saved.dailyStudyHours || plan.dailyStudyHours || 2,
    preferredProgrammingLanguage:
      saved.preferredProgrammingLanguage ||
      plan.preferredProgrammingLanguage ||
      INITIAL_PREFERENCES.preferredProgrammingLanguage,
    selectedTechnologies:
      saved.selectedTechnologies || plan.selectedTechnologies || [],
  };
};

const isSameTechnologySet = (left = [], right = []) =>
  left.length === right.length &&
  left.every((technology) =>
    right.some((other) => other.toLocaleLowerCase() === technology.toLocaleLowerCase())
  );

const preferencesDifferFromRoadmap = (plan) => {
  const preferences = getPreferencesFromPlan(plan);
  return (
    preferences.companySlug !== (plan.companyId?.slug || '') ||
    preferences.jobRole !== plan.jobRole ||
    preferences.currentSkillLevel !== plan.currentSkillLevel ||
    Number(preferences.preparationDurationDays) !== plan.preparationDurationDays ||
    Number(preferences.dailyStudyHours) !== plan.dailyStudyHours ||
    preferences.preferredProgrammingLanguage !== plan.preferredProgrammingLanguage ||
    !isSameTechnologySet(
      preferences.selectedTechnologies,
      (plan.technologyRoadmap || []).map((technology) => technology.technology)
    )
  );
};

const getTopicStatus = (plan, technology, topicName) => {
  const key = `${technology.toLocaleLowerCase()}:${topicName.toLocaleLowerCase()}`;
  const completedTopic =
    (plan.completedTopics || []).find(
      (item) => `${item.technology.toLocaleLowerCase()}:${item.topic.toLocaleLowerCase()}` === key
    ) ||
    (plan.dailyTasks || []).find(
      (task) =>
        task.status === 'completed' &&
        task.technology?.toLocaleLowerCase() === technology.toLocaleLowerCase() &&
        (task.topics || []).some((topic) => topic.toLocaleLowerCase() === topicName.toLocaleLowerCase())
    );
  if (completedTopic) {
    return 'completed';
  }
  if (
    (plan.dailyTasks || []).some(
      (task) =>
        task.status === 'in_progress' &&
        task.technology?.toLocaleLowerCase() === technology.toLocaleLowerCase() &&
        (task.topics || []).some((topic) => topic.toLocaleLowerCase() === topicName.toLocaleLowerCase())
    )
  ) {
    return 'in_progress';
  }
  return 'not_started';
};

function PlanForm({
  mode,
  preferences,
  setPreferences,
  companies,
  onCreate,
  onSavePreferences,
  onRegenerate,
  onCancel,
  busy,
  errorMessage,
}) {
  const [customTechnology, setCustomTechnology] = useState('');
  const roleSuggestions = PREPARATION_TECHNOLOGY_SUGGESTIONS[preferences.jobRole] || [];
  const selectedTechnologies = preferences.selectedTechnologies || [];
  const update = (key, value) =>
    setPreferences((current) => ({ ...current, [key]: value }));

  const toggleTechnology = (technology) => {
    const exists = selectedTechnologies.some(
      (selected) => selected.toLocaleLowerCase() === technology.toLocaleLowerCase()
    );
    if (exists) {
      update(
        'selectedTechnologies',
        selectedTechnologies.filter(
          (selected) => selected.toLocaleLowerCase() !== technology.toLocaleLowerCase()
        )
      );
      return;
    }
    if (selectedTechnologies.length < 7) {
      update('selectedTechnologies', [...selectedTechnologies, technology]);
    }
  };

  const addCustomTechnology = () => {
    const technology = customTechnology.trim().replace(/\s+/g, ' ');
    if (
      !technology ||
      technology.length > 80 ||
      selectedTechnologies.length >= 7 ||
      selectedTechnologies.some(
        (selected) => selected.toLocaleLowerCase() === technology.toLocaleLowerCase()
      )
    ) {
      return;
    }
    update('selectedTechnologies', [...selectedTechnologies, technology]);
    setCustomTechnology('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const action = event.nativeEvent.submitter?.value;
    if (mode === 'create') onCreate();
    else if (action === 'save') onSavePreferences();
    else if (action === 'regenerate') onRegenerate();
  };

  return (
    <form className="planner-form" onSubmit={handleSubmit}>
      <label>
        Company
        <select
          required
          value={preferences.companySlug}
          onChange={(event) => update('companySlug', event.target.value)}
        >
          <option value="">Choose a company</option>
          {companies.map((company) => (
            <option key={company.slug} value={company.slug}>{company.name}</option>
          ))}
        </select>
      </label>
      <label>
        Job role
        <select value={preferences.jobRole} onChange={(event) => update('jobRole', event.target.value)}>
          {JOB_ROLES.map((role) => <option key={role}>{role}</option>)}
        </select>
      </label>
      <label>
        Skill level
        <select
          value={preferences.currentSkillLevel}
          onChange={(event) => update('currentSkillLevel', event.target.value)}
        >
          {SKILL_LEVELS.map((level) => (
            <option key={level} value={level}>{level[0].toUpperCase() + level.slice(1)}</option>
          ))}
        </select>
      </label>
      <label>
        Preparation length
        <select
          value={preferences.preparationDurationDays}
          onChange={(event) => update('preparationDurationDays', event.target.value)}
        >
          {PLAN_DURATIONS.map((days) => <option key={days} value={days}>{days} days</option>)}
        </select>
      </label>
      <label>
        Study time per day
        <select
          value={preferences.dailyStudyHours}
          onChange={(event) => update('dailyStudyHours', event.target.value)}
        >
          {[0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].map((hours) => (
            <option key={hours} value={hours}>{hours} {hours === 1 ? 'hour' : 'hours'}</option>
          ))}
        </select>
      </label>
      <label>
        Preferred programming language
        <select
          value={preferences.preferredProgrammingLanguage}
          onChange={(event) => update('preferredProgrammingLanguage', event.target.value)}
        >
          {LANGUAGES.map((language) => <option key={language}>{language}</option>)}
        </select>
      </label>

      <fieldset className="planner-technology-fieldset">
        <legend>Technologies to learn <span>Choose 1–7</span></legend>
        <p>Suggestions for {preferences.jobRole}. Add a custom technology if you need one.</p>
        <div className="planner-technology-options">
          {roleSuggestions.map((technology) => (
            <label
              key={technology}
              className={`planner-technology-option ${
                selectedTechnologies.some(
                  (selected) => selected.toLocaleLowerCase() === technology.toLocaleLowerCase()
                )
                  ? 'technology-selected'
                  : ''
              }`}
            >
              <input
                type="checkbox"
                checked={selectedTechnologies.some(
                  (selected) => selected.toLocaleLowerCase() === technology.toLocaleLowerCase()
                )}
                onChange={() => toggleTechnology(technology)}
                disabled={
                  busy ||
                  (selectedTechnologies.length >= 7 &&
                    !selectedTechnologies.some(
                      (selected) => selected.toLocaleLowerCase() === technology.toLocaleLowerCase()
                    ))
                }
              />
              <span>{technology}</span>
            </label>
          ))}
        </div>
        <div className="planner-custom-technology">
          <label htmlFor="planner-custom-technology">Custom technology</label>
          <div>
            <input
              id="planner-custom-technology"
              type="text"
              value={customTechnology}
              maxLength={80}
              placeholder="e.g. Redis or Kubernetes"
              onChange={(event) => setCustomTechnology(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addCustomTechnology();
                }
              }}
            />
            <button
              type="button"
              className="planner-secondary-button"
              onClick={addCustomTechnology}
              disabled={busy || selectedTechnologies.length >= 7 || !customTechnology.trim()}
            >
              Add
            </button>
          </div>
        </div>
        {selectedTechnologies.length > 0 && (
          <div className="planner-selected-technologies" aria-label="Selected technologies">
            {selectedTechnologies.map((technology) => (
              <button
                type="button"
                key={technology}
                onClick={() => toggleTechnology(technology)}
                disabled={busy}
                aria-label={`Remove ${technology}`}
              >
                {technology} <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}
        {selectedTechnologies.length === 0 && (
          <p className="planner-selection-hint">Select at least one technology to continue.</p>
        )}
      </fieldset>

      <div className="planner-form-note">
        <BsStars />
        <span>
          Gemini creates a learning roadmap with ordered topics, practical activities, revision milestones, and a schedule. It does not create interview questions.
        </span>
      </div>
      {mode === 'edit' && (
        <p className="planner-form-note planner-preferences-note">
          Saving preferences will not change your current roadmap. Regenerate it when you are ready to apply these selections.
        </p>
      )}
      {errorMessage && <p className="planner-generation-error" role="alert">{errorMessage}</p>}
      {mode === 'create' ? (
        <button
          className="planner-primary-button planner-form-submit"
          type="submit"
          disabled={busy || companies.length === 0 || selectedTechnologies.length === 0}
        >
          {busy ? <span className="planner-spinner" /> : <BsLightningChargeFill />}
          {busy ? 'Gemini is building your roadmap…' : 'Create Preparation Plan'}
        </button>
      ) : (
        <div className="planner-edit-actions">
          <button
            className="planner-secondary-button"
            type="submit"
            value="save"
            disabled={busy || selectedTechnologies.length === 0}
          >
            Save Preferences
          </button>
          <button
            className="planner-primary-button"
            type="submit"
            value="regenerate"
            disabled={busy || selectedTechnologies.length === 0}
          >
            {busy ? <span className="planner-spinner" /> : <BsArrowClockwise />}
            {busy ? 'Generating roadmap…' : 'Regenerate Roadmap'}
          </button>
          <button type="button" className="planner-text-button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        </div>
      )}
    </form>
  );
}

function LoadingPanel() {
  return (
    <div className="planner-loading" role="status" aria-label="Loading preparation plan">
      <span className="planner-spinner" />
      <span>Loading your preparation workspace…</span>
    </div>
  );
}

function PreparationPlannerPage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [companiesError, setCompaniesError] = useState('');
  const [plan, setPlan] = useState(null);
  const [plans, setPlans] = useState([]);
  const [progress, setProgress] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [topicData, setTopicData] = useState({ topics: [], repeatedIncorrectQuestions: [] });
  const [preferences, setPreferences] = useState(INITIAL_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pageError, setPageError] = useState(null);
  const [generationError, setGenerationError] = useState('');
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [retry, setRetry] = useState(0);
  const [tab, setTab] = useState('plan');
  const [selectedDay, setSelectedDay] = useState(1);
  const [activeTask, setActiveTask] = useState(null);
  const workspaceRequest = useRef(0);
  const busyRequest = useRef(false);

  const loadCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    setCompaniesError('');
    try {
      setCompanies(await getCompanies());
    } catch (error) {
      setCompaniesError(getErrorMessage(error));
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const loadWorkspace = useCallback(async () => {
    const requestId = workspaceRequest.current + 1;
    workspaceRequest.current = requestId;
    setLoading(true);
    setPageError(null);
    try {
      const selectedPlan = planId
        ? await getPreparationPlan(planId)
        : await getCurrentPreparationPlan();
      if (requestId !== workspaceRequest.current) return;
      setPlan(selectedPlan);
      if (!selectedPlan) {
        setPreferences(INITIAL_PREFERENCES);
        setProgress(null);
        setReadiness(null);
        setAssessment(null);
        setTopicData({ topics: [], repeatedIncorrectQuestions: [] });
        setShowEditForm(false);
        setGenerationError('');
        try {
          setPlans(await getPreparationPlans());
          if (requestId === workspaceRequest.current) setHistoryError('');
        } catch (error) {
          if (requestId === workspaceRequest.current) setHistoryError(getErrorMessage(error));
        }
        return;
      }

      setShowPlanForm(false);
      setShowEditForm(false);
      setGenerationError('');
      setPreferences(getPreferencesFromPlan(selectedPlan));
      const periodDays = [...new Set((selectedPlan.dailyTasks || []).map((task) => task.day))];
      setSelectedDay((day) => (periodDays.includes(day) ? day : periodDays[0] || 1));
      const results = await Promise.allSettled([
        getPreparationProgress(selectedPlan._id),
        getPreparationReadiness(selectedPlan._id),
        getPreparationTopics(),
        getPreparationPlans(),
      ]);
      if (requestId !== workspaceRequest.current) return;
      if (results[0].status === 'fulfilled') setProgress(results[0].value);
      if (results[1].status === 'fulfilled') {
        setReadiness(results[1].value.readiness);
        setAssessment(results[1].value.assessment);
      }
      if (results[2].status === 'fulfilled') setTopicData(results[2].value);
      if (results[3].status === 'fulfilled') {
        setPlans(results[3].value);
        setHistoryError('');
      } else {
        setHistoryError(getErrorMessage(results[3].reason));
      }
    } catch (error) {
      if (requestId === workspaceRequest.current) {
        setPageError(describeWorkspaceError(error, Boolean(planId)));
      }
    } finally {
      if (requestId === workspaceRequest.current) setLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    loadWorkspace();
    return () => { workspaceRequest.current += 1; };
  }, [loadWorkspace, retry]);

  const dailyTasks = plan?.dailyTasks || [];
  const schedulePeriods = useMemo(
    () => [...new Set(dailyTasks.map((task) => task.day))].sort((left, right) => left - right),
    [dailyTasks]
  );
  const tasksForSelectedDay = useMemo(
    () => dailyTasks.filter((task) => task.day === Number(selectedDay)),
    [dailyTasks, selectedDay]
  );
  const isReadOnly = plan?.status !== 'active';
  const progressPercent = progress?.taskCompletionPercentage || 0;
  const activeTopicCount =
    topicData.topics?.filter((topic) => topic.status !== 'not_practiced').length || 0;

  const runExclusive = async (action) => {
    if (busyRequest.current) return null;
    busyRequest.current = true;
    setBusy(true);
    try {
      return await action();
    } finally {
      busyRequest.current = false;
      setBusy(false);
    }
  };

  const createPlan = async () => {
    setGenerationError('');
    try {
      const nextPlan = await runExclusive(() =>
        createPreparationPlan(normalizePreferences(preferences))
      );
      if (!nextPlan) return;
      toast.success('Your technology-learning roadmap is ready.');
      navigate(`/preparation/${nextPlan._id}`, { replace: true });
    } catch (error) {
      const message =
        error.response?.status === 502 || error.response?.status === 503
          ? 'Gemini could not generate the roadmap. Your selections are unchanged—please retry.'
          : getErrorMessage(error);
      setGenerationError(message);
      toast.error(message);
    }
  };

  const savePreferences = async () => {
    setGenerationError('');
    try {
      const updatedPlan = await runExclusive(() =>
        savePreparationPlanPreferences(plan._id, normalizePreferences(preferences))
      );
      if (!updatedPlan) return;
      setPlan(updatedPlan);
      setPreferences(getPreferencesFromPlan(updatedPlan));
      setShowEditForm(false);
      toast.success('Your preferences were saved. The current roadmap is unchanged.');
      await loadWorkspace();
    } catch (error) {
      const message = getErrorMessage(error);
      setGenerationError(message);
      toast.error(message);
    }
  };

  const regenerateRoadmap = async () => {
    setGenerationError('');
    try {
      const updatedPlan = await runExclusive(() =>
        regeneratePreparationPlan(plan._id, normalizePreferences(preferences))
      );
      if (!updatedPlan) return;
      setPlan(updatedPlan);
      setPreferences(getPreferencesFromPlan(updatedPlan));
      setShowEditForm(false);
      setSelectedDay(1);
      toast.success('Your roadmap was regenerated. Your plan and completed topics were preserved.');
      await loadWorkspace();
    } catch (error) {
      const message =
        error.response?.status === 502 || error.response?.status === 503
          ? 'Gemini could not regenerate the roadmap. Your selections and current progress are unchanged—please retry.'
          : getErrorMessage(error);
      setGenerationError(message);
      toast.error(message);
    }
  };

  const updateTask = async (task, status) => {
    try {
      const updated = await runExclusive(() =>
        status === 'completed'
          ? completePreparationTask(plan._id, task._id)
          : updatePreparationTask(plan._id, task._id, status)
      );
      if (!updated) return;
      setActiveTask(null);
      toast.success(status === 'completed' ? 'Learning task marked complete.' : 'Learning task started.');
      await loadWorkspace();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const openTask = async (task) => {
    try {
      const details = await getPreparationTask(plan._id, task._id);
      setActiveTask(details.task);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const refreshPlanHistory = async () => {
    try {
      setPlans(await getPreparationPlans());
      setHistoryError('');
    } catch (error) {
      setHistoryError(getErrorMessage(error));
    }
  };

  const loadHistory = async () => {
    setTab('history');
    await refreshPlanHistory();
  };

  if (loading) {
    return <main className="preparation-page"><LoadingPanel /></main>;
  }

  if (pageError) {
    return (
      <main className="preparation-page">
        <section className="planner-state-card" role="alert">
          <span className="planner-state-icon">!</span>
          <h1>{pageError.title}</h1>
          <p>{pageError.message}</p>
          {['invalid-plan', 'unavailable-plan'].includes(pageError.kind) ? (
            <button type="button" className="planner-primary-button" onClick={() => navigate('/preparation', { replace: true })}>
              Return to Preparation Planner
            </button>
          ) : (
            <button type="button" className="planner-primary-button" onClick={() => setRetry((value) => value + 1)}>
              <BsArrowClockwise /> Try again
            </button>
          )}
        </section>
      </main>
    );
  }

  if (!plan) {
    return (
      <main className="preparation-page">
        <header className="planner-page-header">
          <div>
            <span className="planner-eyebrow">YOUR PERSONAL ROADMAP</span>
            <h1>Create Your Personalized Preparation Plan</h1>
            <p>A technology-learning roadmap built around your target company, role, experience, and time.</p>
          </div>
          <span className="planner-header-icon"><BsCalendarCheck /></span>
        </header>

        <section className="planner-welcome-card">
          <span className="planner-welcome-mark"><BsStars /></span>
          <div className="planner-welcome-copy">
            <span className="planner-eyebrow">START WITH A PLAN THAT FITS YOU</span>
            <h2>Learn the technologies behind your next opportunity.</h2>
            <p>Choose your company, role, skill level, study schedule, programming language, and technologies. Gemini will create a structured learning roadmap—not an interview question list.</p>
            <button
              type="button"
              className="planner-primary-button"
              onClick={() => setShowPlanForm(true)}
            >
              <BsCalendarCheck /> Create Preparation Plan
            </button>
          </div>
          <div className="planner-welcome-points">
            <span><BsCheckCircleFill /> Ordered topics and learning objectives</span>
            <span><BsCheckCircleFill /> Practical activities and revision milestones</span>
            <span><BsCheckCircleFill /> Progress kept separate from readiness evidence</span>
          </div>
        </section>

        {showPlanForm && (
          <section className="planner-setup-card">
            <div className="planner-setup-heading">
              <span className="planner-card-icon"><BsStars /></span>
              <div>
                <h2>Configure your preparation plan</h2>
                <p>Your selections stay in this form if Gemini needs to be retried.</p>
              </div>
              <button
                type="button"
                className="planner-icon-button planner-form-close"
                onClick={() => setShowPlanForm(false)}
                aria-label="Close plan configuration"
              >
                ×
              </button>
            </div>
            {companiesLoading ? (
              <div className="planner-company-loading" role="status">
                <span className="planner-spinner" /> Loading company choices…
              </div>
            ) : companiesError ? (
              <div className="planner-company-error" role="alert">
                <p>{companiesError}</p>
                <button type="button" className="planner-secondary-button" onClick={loadCompanies}>
                  <BsArrowClockwise /> Retry company list
                </button>
              </div>
            ) : companies.length === 0 ? (
              <div className="planner-company-error">
                <p>No active companies are available to build a plan yet.</p>
                <Link to="/company-preparation" className="planner-secondary-button">Explore Company Preparation</Link>
              </div>
            ) : (
              <PlanForm
                mode="create"
                preferences={preferences}
                setPreferences={setPreferences}
                companies={companies}
                onCreate={createPlan}
                busy={busy}
                errorMessage={generationError}
              />
            )}
          </section>
        )}

        {plans.length > 0 && (
          <section className="planner-saved-plans">
            <div className="planner-panel-heading">
              <div>
                <span className="planner-eyebrow">YOUR HISTORY</span>
                <h2>Previously saved plans</h2>
              </div>
            </div>
            {historyError && <p className="planner-history-error" role="alert">{historyError}</p>}
            {plans.map((item) => (
              <button
                type="button"
                className="planner-history-item"
                key={item._id}
                onClick={() => navigate(`/preparation/${item._id}`)}
              >
                <span className="planner-history-icon"><BsBook /></span>
                <span className="planner-history-copy">
                  <strong>{item.title}</strong>
                  <small>{item.companyName} · {item.jobRole} · {item.preparationDurationDays} days</small>
                </span>
                <span className={`planner-plan-status status-${item.status}`}>{item.status}</span>
                <BsArrowRight />
              </button>
            ))}
          </section>
        )}
        {historyError && plans.length === 0 && (
          <p className="planner-history-error" role="alert">
            Saved plan history could not be loaded.{' '}
            <button type="button" className="planner-text-button" onClick={refreshPlanHistory}>Retry</button>
          </p>
        )}
      </main>
    );
  }

  const scoreStatus = readinessLabels[readiness?.status] || 'Not enough data';
  const activityDays = (progress?.activityTimeline || []).filter(
    (day) => day.tasksStarted || day.tasksCompleted || day.practiceAttempts
  );

  return (
    <main className="preparation-page">
      <header className="planner-page-header planner-active-header">
        <div>
          <span className="planner-eyebrow">{plan.companyName} · {plan.jobRole}</span>
          <h1>{plan.title}</h1>
          <p>
            {plan.preparationDurationDays}-day roadmap · {plan.scheduleUnit === 'weekly' ? 'weekly milestones' : 'daily sessions'} · {plan.dailyStudyHours} study hours per day · {plan.preferredProgrammingLanguage}
            {plan.selectedTechnologies?.length > 0 && ` · ${plan.selectedTechnologies.join(', ')}`}
          </p>
          {preferencesDifferFromRoadmap(plan) && (
            <p className="planner-unsynced-notice" role="status">
              Saved preferences differ from this roadmap. Regenerate when ready to apply them.
            </p>
          )}
        </div>
        <div className="planner-active-header-actions">
          {plan.status === 'active' && (
            <button
              type="button"
              className="planner-secondary-button"
              onClick={() => {
                setPreferences(getPreferencesFromPlan(plan));
                setGenerationError('');
                setShowEditForm((current) => !current);
              }}
              aria-expanded={showEditForm}
            >
              <BsPencilSquare /> {showEditForm ? 'Close editor' : 'Edit Plan'}
            </button>
          )}
          <div className={`planner-plan-status status-${plan.status}`}>{plan.status}</div>
        </div>
      </header>

      {showEditForm && (
        <section className="planner-setup-card planner-edit-card">
          <div className="planner-setup-heading">
            <span className="planner-card-icon"><BsPencilSquare /></span>
            <div>
              <h2>Edit plan preferences</h2>
              <p>Save your preferences without changing this roadmap, or regenerate to apply them.</p>
            </div>
          </div>
          {companiesLoading ? (
            <div className="planner-company-loading" role="status"><span className="planner-spinner" /> Loading company choices…</div>
          ) : companiesError ? (
            <div className="planner-company-error" role="alert">
              <p>{companiesError}</p>
              <button type="button" className="planner-secondary-button" onClick={loadCompanies}><BsArrowClockwise /> Retry</button>
            </div>
          ) : (
            <PlanForm
              mode="edit"
              preferences={preferences}
              setPreferences={setPreferences}
              companies={companies}
              onSavePreferences={savePreferences}
              onRegenerate={regenerateRoadmap}
              onCancel={() => {
                setPreferences(getPreferencesFromPlan(plan));
                setGenerationError('');
                setShowEditForm(false);
              }}
              busy={busy}
              errorMessage={generationError}
            />
          )}
        </section>
      )}

      <nav className="planner-tabs" aria-label="Preparation plan sections">
        <button type="button" className={tab === 'plan' ? 'active' : ''} onClick={() => setTab('plan')}>
          <BsCalendarCheck /> My plan
        </button>
        <button type="button" className={tab === 'insights' ? 'active' : ''} onClick={() => setTab('insights')}>
          <BsBarChart /> Progress & insights
        </button>
        <button type="button" className={tab === 'history' ? 'active' : ''} onClick={loadHistory}>
          <BsClock /> Plan history
        </button>
      </nav>

      {tab === 'plan' && (
        <>
          <section className="planner-overview-grid">
            <article className="planner-progress-card">
              <div className="planner-progress-copy">
                <span className="planner-eyebrow">YOUR LEARNING ACTIVITY</span>
                <h2>{progress?.completedTasks || 0}<span> / {progress?.totalTasks || 0} tasks complete</span></h2>
                <p>{progress?.inProgressTasks || 0} in progress · {progress?.pendingTasks || 0} not started</p>
              </div>
              <div className="planner-progress-ring" style={{ '--progress': `${progressPercent}%` }} aria-label={`${progressPercent}% complete`}>
                <span>{progressPercent}%</span>
              </div>
              <div className="planner-progress-track"><span style={{ width: `${progressPercent}%` }} /></div>
              <div className="planner-progress-foot">
                <span>
                  {progress?.completedPeriods || 0} complete {plan.scheduleUnit === 'weekly' ? 'weeks' : 'days'}
                </span>
                <span>{progress?.activePreparationDaysInLastWeek || 0} active days this week</span>
              </div>
            </article>
            <article className="planner-readiness-card">
              <span className="planner-stat-icon"><BsBarChart /></span>
              <span className="planner-stat-label">Readiness assessment</span>
              <strong>{readiness?.score === null || readiness?.score === undefined ? scoreStatus : `${readiness.score}%`}</strong>
              <p>{readiness?.explanation || 'Record measured practice to build an evidence-based readiness signal.'}</p>
              <small>Task completion does not increase this score. It is not a guarantee of interview readiness.</small>
            </article>
            <article className="planner-practice-card">
              <span className="planner-stat-icon"><BsLightningChargeFill /></span>
              <span className="planner-stat-label">Recorded practice</span>
              <strong>{progress?.allPractice?.attempted || 0}</strong>
              <p>{progress?.allPractice?.accuracyPercentage === null || progress?.allPractice?.accuracyPercentage === undefined
                ? 'Accuracy appears after you self-assess practice answers.'
                : `${progress.allPractice.accuracyPercentage}% self-assessed accuracy`}</p>
              <small>Practice results are self-reported, not independently graded.</small>
            </article>
          </section>

          <section className="planner-content-grid">
            <div className="planner-main-column">
              <section className="planner-panel">
                <div className="planner-panel-heading">
                  <div>
                    <span className="planner-eyebrow">LEARNING SCHEDULE</span>
                    <h2>Your roadmap</h2>
                  </div>
                  <label className="planner-day-select">
                    <span className="visually-hidden">Select preparation period</span>
                    <select value={selectedDay} onChange={(event) => setSelectedDay(Number(event.target.value))}>
                      {schedulePeriods.map((day, index) => (
                        <option key={day} value={day}>
                          {plan.scheduleUnit === 'weekly'
                            ? `Week ${index + 1} · Days ${day}–${Math.min(day + 6, plan.preparationDurationDays)}`
                            : `Day ${day}`}
                        </option>
                      ))}
                    </select>
                    <BsChevronDown />
                  </label>
                </div>
                <div className="planner-task-list">
                  {tasksForSelectedDay.map((task) => (
                    <article
                      className={`planner-task ${task.status === 'completed' ? 'task-complete' : ''} ${task.status === 'in_progress' ? 'task-in-progress' : ''}`}
                      key={task._id}
                    >
                      <span className="planner-task-check">
                        {task.status === 'completed' ? <BsCheckCircleFill /> : <span />}
                      </span>
                      <div className="planner-task-content">
                        <div className="planner-task-meta">
                          <span>{taskTypeLabels[task.taskType] || 'Learning activity'}{task.technology ? ` · ${task.technology}` : ''}</span>
                          <span><BsClock /> {task.estimatedHours}h{plan.scheduleUnit === 'weekly' ? '/week' : ''}</span>
                        </div>
                        <h3>{task.title}</h3>
                        <p>{task.description}</p>
                        {task.topics?.length > 0 && (
                          <div className="planner-topic-chips">
                            {task.topics.map((topic) => <span key={topic}>{topic}</span>)}
                          </div>
                        )}
                        <div className="planner-task-actions">
                          <button
                            type="button"
                            className="planner-secondary-button"
                            onClick={() => openTask(task)}
                          >
                            View learning activity <BsArrowRight />
                          </button>
                          {task.status === 'pending' && !isReadOnly && (
                            <button
                              type="button"
                              className="planner-secondary-button"
                              onClick={() => updateTask(task, 'in_progress')}
                              disabled={busy}
                            >
                              Start learning
                            </button>
                          )}
                          {task.status !== 'completed' && !isReadOnly && (
                            <button
                              type="button"
                              className="planner-complete-button"
                              onClick={() => updateTask(task, 'completed')}
                              disabled={busy}
                            >
                              Mark complete
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                  {tasksForSelectedDay.length === 0 && (
                    <div className="planner-empty-day">No learning task is scheduled for this period.</div>
                  )}
                </div>
              </section>

              <section className="planner-panel planner-roadmap-panel">
                <div className="planner-panel-heading">
                  <div><span className="planner-eyebrow">TECHNOLOGY LEARNING ROADMAP</span><h2>Topics, practice, and revision</h2></div>
                </div>
                <p>{plan.roadmap}</p>
                {plan.technologyRoadmap?.length ? (
                  <div className="planner-technology-roadmaps">
                    {plan.technologyRoadmap.map((technology) => (
                      <details className="planner-technology-roadmap" key={technology.technology} open={plan.technologyRoadmap.length === 1}>
                        <summary>
                          <span>{technology.technology}</span>
                          <small>{technology.topics.length} ordered topics</small>
                        </summary>
                        {technology.learningObjectives?.length > 0 && (
                          <div className="planner-learning-objectives">
                            <h3>Learning objectives</h3>
                            <ul>{technology.learningObjectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
                          </div>
                        )}
                        <ol className="planner-technology-topic-list">
                          {technology.topics.map((topic) => {
                            const status = getTopicStatus(plan, technology.technology, topic.name);
                            return (
                              <li key={topic.name} className={`planner-technology-topic topic-state-${status}`}>
                                <div className="planner-technology-topic-heading">
                                  <span className="planner-topic-order">{topic.order}</span>
                                  <div><h3>{topic.name}</h3><span>{topic.estimatedHours} estimated learning hours · {status.replace('_', ' ')}</span></div>
                                </div>
                                <div className="planner-topic-detail-grid">
                                  <section><h4>Subtopics</h4><ul>{topic.subtopics.map((item) => <li key={item}>{item}</li>)}</ul></section>
                                  <section><h4>Learning objectives</h4><ul>{topic.learningObjectives.map((item) => <li key={item}>{item}</li>)}</ul></section>
                                  <section><h4>Practical activities</h4><ul>{topic.practicalActivities.map((item) => <li key={item}>{item}</li>)}</ul></section>
                                  <section><h4>Revision milestones</h4><ul>{topic.revisionMilestones.map((item) => <li key={item}>{item}</li>)}</ul></section>
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      </details>
                    ))}
                  </div>
                ) : (
                  <div className="planner-legacy-roadmap-note">
                    This saved plan predates technology roadmaps. Edit it to select technologies and regenerate when you are ready.
                  </div>
                )}
                {plan.importantTopics?.length > 0 && (
                  <>
                    <h3>Priority concepts</h3>
                    <div className="planner-topic-chips">
                      {plan.importantTopics.map((topic) => <span key={topic}>{topic}</span>)}
                    </div>
                  </>
                )}
              </section>
            </div>

            <aside className="planner-side-column">
              <section className="planner-panel planner-insight-panel">
                <div className="planner-panel-heading">
                  <div><span className="planner-eyebrow">PRACTICE EVIDENCE</span><h2>Topic check-in</h2></div>
                  <span className="planner-count-pill">{activeTopicCount} / {topicData.topics?.length || 0}</span>
                </div>
                {(topicData.topics || []).slice(0, 7).map((topic) => (
                  <div className="planner-topic-row" key={topic.category}>
                    <span>{QUESTION_CATEGORY_LABELS[topic.category] || topic.category}</span>
                    <span className={`planner-topic-status topic-${topic.status}`}>
                      {topic.status === 'not_practiced' ? 'Not practiced' : topic.status.replaceAll('_', ' ')}
                    </span>
                  </div>
                ))}
                <p className="planner-fine-print">Limited attempts are marked insufficient, not weak. This is separate from the learning roadmap.</p>
                <button type="button" className="planner-text-button" onClick={() => setTab('insights')}>
                  View all insights <BsArrowRight />
                </button>
              </section>
              <section className="planner-panel planner-activity-panel">
                <span className="planner-eyebrow">RECENT ACTIVITY</span>
                <h2>Preparation over time</h2>
                {activityDays.length ? (
                  <div className="planner-activity-list">
                    {activityDays.slice(-7).reverse().map((day) => (
                      <div key={day.date}>
                        <time dateTime={day.date}>{new Date(`${day.date}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })}</time>
                        <span>{day.tasksStarted} started · {day.tasksCompleted} completed · {day.practiceAttempts} practice attempts</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="planner-fine-print">Your learning and practice activity will appear here as you begin.</p>
                )}
              </section>
            </aside>
          </section>
        </>
      )}

      {tab === 'insights' && (
        <section className="planner-insights-layout">
          <article className="planner-panel">
            <span className="planner-eyebrow">YOUR SIGNALS</span>
            <h2>Progress from actual activity</h2>
            <p className="planner-panel-intro">Task completion shows learning activity only. Readiness is based on recorded practice accuracy and completed assessments, not on checking off the roadmap.</p>
            <div className="planner-insight-metrics">
              <div><span>Task completion</span><strong>{progress?.taskCompletionPercentage ?? 0}%</strong></div>
              <div><span>Tasks in progress</span><strong>{progress?.inProgressTasks ?? 0}</strong></div>
              <div><span>Practice accuracy</span><strong>{progress?.allPractice?.accuracyPercentage ?? '—'}{progress?.allPractice?.accuracyPercentage !== null && progress?.allPractice?.accuracyPercentage !== undefined ? '%' : ''}</strong></div>
              <div><span>Assessment accuracy</span><strong>{assessment?.accuracyPercentage ?? '—'}{assessment?.accuracyPercentage !== null && assessment?.accuracyPercentage !== undefined ? '%' : ''}</strong></div>
              <div><span>Recorded practice time</span><strong>{((progress?.allPractice?.timeSpentSeconds || 0) / 3600).toFixed(1)}h</strong></div>
              <div><span>Readiness category</span><strong>{scoreStatus}</strong></div>
            </div>
            <p className="planner-fine-print">{readiness?.explanation}</p>
            <p className="planner-fine-print">Recorded practice time comes from timed attempts. Estimated learning hours are not reported as time actually studied.</p>
          </article>
          <article className="planner-panel">
            <span className="planner-eyebrow">TOPIC PERFORMANCE</span>
            <h2>Evidence by question category</h2>
            <div className="planner-topic-table">
              {(topicData.topics || []).map((topic) => (
                <div className="planner-topic-table-row" key={topic.category}>
                  <span>{QUESTION_CATEGORY_LABELS[topic.category] || topic.category}</span>
                  <span>{topic.attempts} graded</span>
                  <span>{topic.unscoredHistoricalQuestions ? `${topic.unscoredHistoricalQuestions} prior practice` : ''}</span>
                  <strong className={`planner-topic-status topic-${topic.status}`}>
                    {topic.accuracyPercentage === null ? topic.status.replaceAll('_', ' ') : `${topic.accuracyPercentage}%`}
                  </strong>
                </div>
              ))}
            </div>
            <p className="planner-fine-print">A topic is only labeled weak after at least three recorded answers. Results are self-assessed.</p>
          </article>
          <article className="planner-panel">
            <span className="planner-eyebrow">LEARNING PROGRESS</span>
            <h2>Technology and topic status</h2>
            {plan.technologyRoadmap?.length ? (
              <div className="planner-technology-progress-list">
                {plan.technologyRoadmap.map((technology) => {
                  const topicStatuses = technology.topics.map((topic) => ({
                    name: topic.name,
                    status: getTopicStatus(plan, technology.technology, topic.name),
                  }));
                  return (
                    <section key={technology.technology}>
                      <h3>{technology.technology}</h3>
                      {topicStatuses.map((topic) => (
                        <div className="planner-topic-row" key={topic.name}>
                          <span>{topic.name}</span>
                          <span className={`planner-topic-status topic-${topic.status}`}>{topic.status.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </section>
                  );
                })}
              </div>
            ) : (
              <p className="planner-fine-print">This saved plan has no technology-specific roadmap yet.</p>
            )}
          </article>
        </section>
      )}

      {tab === 'history' && (
        <section className="planner-panel planner-history-panel">
          <div className="planner-panel-heading">
            <div><span className="planner-eyebrow">YOUR SAVED ROADMAPS</span><h2>Plan history</h2></div>
            <button type="button" className="planner-icon-button" onClick={loadHistory} aria-label="Refresh plan history"><BsArrowClockwise /></button>
          </div>
          {historyError && <p className="planner-history-error" role="alert">{historyError}</p>}
          {plans.length === 0 ? <p>No preparation plans yet.</p> : plans.map((item) => (
            <button
              type="button"
              className={`planner-history-item ${String(item._id) === String(plan._id) ? 'history-current' : ''}`}
              key={item._id}
              onClick={() => navigate(`/preparation/${item._id}`)}
            >
              <span className="planner-history-icon"><BsBook /></span>
              <span className="planner-history-copy">
                <strong>{item.title}</strong>
                <small>{item.companyName} · {item.jobRole} · {item.preparationDurationDays} days · Version {item.planVersion}</small>
              </span>
              <span className={`planner-plan-status status-${item.status}`}>{item.status}</span>
              <BsArrowRight />
            </button>
          ))}
        </section>
      )}

      {activeTask && (
        <div className="planner-modal-backdrop" onMouseDown={() => !busy && setActiveTask(null)}>
          <section
            className="planner-task-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="planner-task-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="planner-dialog-close" onClick={() => setActiveTask(null)} aria-label="Close task details">×</button>
            <span className="planner-eyebrow">
              {plan.scheduleUnit === 'weekly'
                ? `WEEK ${Math.floor((activeTask.day - 1) / 7) + 1} · DAYS ${activeTask.day}–${Math.min(activeTask.day + 6, plan.preparationDurationDays)}`
                : `DAY ${activeTask.day}`}
              {' · '}{activeTask.technology || taskTypeLabels[activeTask.taskType] || 'LEARNING ACTIVITY'}
            </span>
            <h2 id="planner-task-title">{activeTask.title}</h2>
            <p>{activeTask.description}</p>
            {activeTask.topicExplanation && <div className="planner-task-explanation">{activeTask.topicExplanation}</div>}
            {activeTask.topics?.length > 0 && (
              <div className="planner-topic-chips">{activeTask.topics.map((topic) => <span key={topic}>{topic}</span>)}</div>
            )}
            {activeTask.questionIds?.length > 0 && (
              <p className="planner-legacy-roadmap-note">
                This older plan contains linked question-library practice. Questions remain in the Company Preparation Hub; this roadmap tracks learning tasks separately.
                {' '}<Link to="/company-preparation">Open Company Preparation Hub</Link>
              </p>
            )}
            {!isReadOnly && activeTask.status === 'pending' && (
              <button type="button" className="planner-secondary-button" onClick={() => updateTask(activeTask, 'in_progress')} disabled={busy}>
                Start learning
              </button>
            )}
            {!isReadOnly && activeTask.status !== 'completed' && (
              <button type="button" className="planner-primary-button planner-modal-complete" onClick={() => updateTask(activeTask, 'completed')} disabled={busy}>
                <BsCheckCircleFill /> Mark learning task complete
              </button>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default PreparationPlannerPage;
