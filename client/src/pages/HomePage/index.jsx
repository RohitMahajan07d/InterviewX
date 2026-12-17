import { useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import {
  getDashboardAnalytics,
  deleteHistoryItem,
} from '../../services/historyService.js';
import { getPreparationPerformance } from '../../services/preparationPlannerService.js';
import InterviewCard from '../../components/InterviewCard';
import {
  BsArrowRight,
  BsArrowDownRight,
  BsArrowUpRight,
  BsCalendarCheck,
  BsCheckCircleFill,
  BsChatSquareTextFill,
  BsGraphUpArrow,
  BsLightningChargeFill,
  BsStars,
  BsTrophyFill,
} from 'react-icons/bs';
import toast from 'react-hot-toast';
import './index.css';

const formatDate = (dateValue) => {
  if (!dateValue) return 'Date unavailable';
  return new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

function HomePage() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [preparation, setPreparation] = useState(null);
  const [preparationLoading, setPreparationLoading] = useState(true);
  const [preparationError, setPreparationError] = useState('');

  const loadAnalytics = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setLoading(true);
    setDashboardError('');
    try {
      setAnalytics(await getDashboardAnalytics());
    } catch (error) {
      setDashboardError(
        error.response?.status === 401
          ? 'Your session expired. Sign in again to view your analytics.'
          : 'Your interview analytics could not be loaded.'
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const loadPreparation = useCallback(async () => {
    setPreparationLoading(true);
    setPreparationError('');
    try {
      setPreparation(await getPreparationPerformance());
    } catch (error) {
      const status = error.response?.status;
      setPreparationError(
        status === 401
          ? 'Your session expired. Sign in again to view your preparation insights.'
          : status === 404
            ? 'Preparation performance is not available on this server yet.'
            : 'Your preparation performance could not be loaded.'
      );
    } finally {
      setPreparationLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPreparation();
  }, [loadPreparation]);

  const handleDelete = async (id) => {
    try {
      await deleteHistoryItem(id);
      toast.success('Interview deleted');
      await loadAnalytics({ showLoading: false });
    } catch (error) {
      toast.error('Failed to delete interview');
    }
  };

  const handleCardClick = (interview) => {
    if (!interview.hasFeedback) {
      toast.error('Detailed feedback is not available for this interview yet.');
      return;
    }
    navigate(`/feedback/${interview._id}`);
  };

  const performanceHistory = analytics?.performanceHistory || [];
  const recentInterviews = analytics?.recentInterviews || [];
  const skills = analytics?.skillAnalytics || [];
  const scoreTrendLabel =
    analytics?.scoreTrend === 'up'
      ? `Up ${analytics.scoreChange} points`
      : analytics?.scoreTrend === 'down'
      ? `Down ${Math.abs(analytics.scoreChange)} points`
      : analytics?.scoreTrend === 'steady'
      ? 'Holding steady'
      : analytics?.latestScore === null && analytics?.completedInterviews
      ? 'Latest feedback pending'
      : 'More scored interviews needed';
  const latestScoreFootnote =
    analytics?.latestScore === null || analytics?.latestScore === undefined
      ? analytics?.completedInterviews
        ? 'Latest feedback is pending'
        : 'Complete an interview to get a score'
      : analytics.scoreChange === null
      ? 'Complete another scored interview to compare'
      : `${analytics.scoreChange > 0 ? '+' : ''}${analytics.scoreChange} vs. previous (${analytics.previousScore})`;

  return (
    <div className="home-page">
      <header className="home-page-header">
        <div>
          <span className="eyebrow-label">YOUR INTERVIEW STUDIO</span>
          <h1 className="home-welcome-heading">
            Hey {user?.name?.split(' ')[0] || 'there'}, ready to level up?
          </h1>
          <p className="home-welcome-subtitle">
            Your next opportunity is closer than you think. Let&apos;s get a few reps in.
          </p>
        </div>
        <div className="home-date-pill">
          <span className="home-live-dot" />
          Your space to practice
        </div>
      </header>

      <section className="home-hero">
        <div className="home-hero-content">
          <span className="home-hero-kicker"><BsStars /> BUILT AROUND YOU</span>
          <h2>Make your next interview your best one.</h2>
          <p>
            Practice out loud, tackle role-specific questions, and get feedback
            that helps you show up with confidence.
          </p>
          <button className="home-start-btn" onClick={() => navigate('/setup')}>
            <BsLightningChargeFill />
            Start a practice interview
            <BsArrowRight className="home-start-arrow" />
          </button>
        </div>
        <div className="home-hero-art" aria-hidden="true">
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
          <div className="hero-sparkle hero-sparkle-one">✦</div>
          <div className="hero-sparkle hero-sparkle-two">✧</div>
          <div className="hero-note-card">
            <span className="hero-note-icon"><BsStars /></span>
            <span>
              <strong>One answer at a time</strong>
              <small>Build your interview confidence</small>
            </span>
          </div>
          <div className="hero-score-card">
            <span className="hero-score-label">YOUR MOMENTUM</span>
            <span className="hero-score-value">
              {analytics ? analytics.completedInterviews : '—'}<small> completed</small>
            </span>
            <span className="hero-score-trend"><BsArrowUpRight /> Keep it going</span>
          </div>
        </div>
      </section>

      <section className="home-stats-row" aria-label="Interview statistics">
        <article className="home-stat-card stat-violet">
          <span className="home-stat-icon"><BsChatSquareTextFill /></span>
          <span className="home-stat-copy">
            <span className="home-stat-label">Total sessions</span>
            <strong className="home-stat-number">
              {analytics ? analytics.totalSessions : '—'}
            </strong>
            <span className="home-stat-footnote">All practice sessions</span>
          </span>
        </article>
        <article className="home-stat-card stat-mint">
          <span className="home-stat-icon"><BsCheckCircleFill /></span>
          <span className="home-stat-copy">
            <span className="home-stat-label">Completed</span>
            <strong className="home-stat-number">
              {analytics ? analytics.completedInterviews : '—'}
            </strong>
            <span className="home-stat-footnote">Successfully completed</span>
          </span>
        </article>
        <article className="home-stat-card stat-peach">
          <span className="home-stat-icon"><BsTrophyFill /></span>
          <span className="home-stat-copy">
            <span className="home-stat-label">Average score</span>
            <strong className="home-stat-number">
              {analytics?.averageScore ?? '—'}
              {analytics?.averageScore !== null && analytics?.averageScore !== undefined && (
                <small>/100</small>
              )}
            </strong>
            <span className="home-stat-footnote">
              {analytics?.scoredCount
                ? `Across ${analytics.scoredCount} scored interviews`
                : 'No interview scores yet'}
            </span>
          </span>
        </article>
        <article className="home-stat-card stat-latest">
          <span className="home-stat-icon"><BsArrowUpRight /></span>
          <span className="home-stat-copy">
            <span className="home-stat-label">Latest score</span>
            <strong className="home-stat-number">
              {analytics?.latestScore ?? '—'}
              {analytics?.latestScore !== null && analytics?.latestScore !== undefined && (
                <small>/100</small>
              )}
            </strong>
            <span className="home-stat-footnote">{latestScoreFootnote}</span>
          </span>
        </article>
      </section>

      <section className="home-dashboard-grid">
        <div className="home-panel home-performance-panel" id="performance">
          <div className="home-section-header">
            <div>
              <span className="eyebrow-label">THE GLOW-UP</span>
              <h2 className="home-section-heading">Your performance</h2>
            </div>
            <span className={`performance-trend trend-${analytics?.scoreTrend || 'pending'}`}>
              {analytics?.scoreTrend === 'down' && <BsArrowDownRight />}
              {analytics?.scoreTrend === 'up' && <BsArrowUpRight />}
              {scoreTrendLabel}
            </span>
          </div>
          {loading && !analytics ? (
            <div className="home-loading-state" role="status">
              <div className="spinner-border" />
              <p className="home-loading-text">Loading your score history...</p>
            </div>
          ) : dashboardError && !analytics ? (
            <div className="home-data-error" role="alert">
              <p>{dashboardError}</p>
              <button type="button" onClick={() => loadAnalytics()}>
                Try again
              </button>
            </div>
          ) : performanceHistory.length ? (
            <div className="performance-chart-wrap">
              <svg
                className="performance-chart-svg"
                viewBox="0 0 680 230"
                role="img"
                aria-labelledby="performance-chart-title performance-chart-description"
              >
                <title id="performance-chart-title">Interview score progression</title>
                <desc id="performance-chart-description">
                  Scores from completed interviews in chronological order. Focus or hover a
                  point to see its interview number, date, and score.
                </desc>
                {[0, 25, 50, 75, 100].map((score) => {
                  const y = 180 - (score / 100) * 150;
                  return (
                    <g key={score}>
                      <line className="chart-grid-line" x1="48" x2="660" y1={y} y2={y} />
                      <text className="chart-axis-label" x="35" y={y + 4} textAnchor="end">
                        {score}
                      </text>
                    </g>
                  );
                })}
                {(() => {
                  const xFor = (index) =>
                    performanceHistory.length === 1
                      ? 354
                      : 54 + (index * 596) / (performanceHistory.length - 1);
                  const yFor = (score) => 180 - (score / 100) * 150;
                  const points = performanceHistory
                    .map((point, index) => `${xFor(index)},${yFor(point.score)}`)
                    .join(' ');
                  const averageY =
                    analytics?.averageScore === null || analytics?.averageScore === undefined
                      ? null
                      : yFor(analytics.averageScore);
                  const labelStep = Math.max(1, Math.ceil(performanceHistory.length / 10));

                  return (
                    <>
                      {averageY !== null && (
                        <>
                          <line
                            className="chart-average-line"
                            x1="48"
                            x2="660"
                            y1={averageY}
                            y2={averageY}
                          />
                          <text className="chart-average-label" x="656" y={averageY - 5} textAnchor="end">
                            Avg {analytics.averageScore}
                          </text>
                        </>
                      )}
                      {performanceHistory.length > 1 && (
                        <polyline className="chart-score-line" points={points} />
                      )}
                      {performanceHistory.map((point, index) => {
                        const x = xFor(index);
                        const y = yFor(point.score);
                        const dateLabel = formatDate(point.date);
                        const showAxisLabel =
                          index % labelStep === 0 || index === performanceHistory.length - 1;
                        return (
                          <g key={point.id}>
                            <circle
                              className="chart-score-point"
                              cx={x}
                              cy={y}
                              r="5"
                              tabIndex="0"
                              role="img"
                              aria-label={`Interview ${point.interviewNumber}, ${dateLabel}, score ${point.score} out of 100`}
                            >
                              <title>
                                Interview #{point.interviewNumber} · {dateLabel} · {point.score}/100
                              </title>
                            </circle>
                            {showAxisLabel && (
                              <text className="chart-axis-label chart-interview-label" x={x} y="207" textAnchor="middle">
                                #{point.interviewNumber}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
              <div className="performance-legend">
                <span><i className="legend-score-dot" /> Interview score</span>
                <span><i className="legend-average-line" /> Average score</span>
                <span>Hover or focus points for date and score</span>
              </div>
            </div>
          ) : (
            <div className="performance-empty">
              <span className="performance-empty-icon"><BsGraphUpArrow /></span>
              <p>
                {analytics?.completedInterviews
                  ? 'Your scores will appear after feedback is generated.'
                  : 'Complete an interview to start your score history.'}
              </p>
              <button type="button" onClick={() => navigate('/setup')}>
                {analytics?.completedInterviews ? 'Start another interview' : 'Start your first interview'}
                <BsArrowRight />
              </button>
            </div>
          )}
        </div>

        <div className="home-panel home-skills-panel">
          <div className="home-section-header">
            <div>
              <span className="eyebrow-label">FROM YOUR FEEDBACK</span>
              <h2 className="home-section-heading">Skill snapshot</h2>
            </div>
            <span className="home-panel-icon"><BsStars /></span>
          </div>
          {skills.length ? (
            <div className="home-skill-list">
              {skills.map((skill) => (
                <div className="home-skill-item" key={skill.key}>
                  <div className="home-skill-heading">
                    <span>
                      {skill.label}
                      <small className="home-skill-sample">
                        {skill.sampleSize} interview{skill.sampleSize === 1 ? '' : 's'}
                      </small>
                    </span>
                    <strong>{skill.score}<small>/100</small></strong>
                  </div>
                  <div
                    className="home-skill-track"
                    role="img"
                    aria-label={`${skill.label}: ${skill.score} out of 100, based on ${skill.sampleSize} interview${skill.sampleSize === 1 ? '' : 's'}`}
                  >
                    <span style={{ width: `${skill.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : loading && !analytics ? (
            <div className="home-skill-empty">Loading feedback insights...</div>
          ) : dashboardError && !analytics ? (
            <div className="home-skill-empty">Feedback insights could not be loaded.</div>
          ) : (
            <div className="home-skill-empty">
              Skill scores will appear here when your saved feedback includes category ratings.
            </div>
          )}
          <div className="home-feedback-insights">
            <div>
              <h3>Recent strengths</h3>
              {dashboardError && !analytics ? (
                <p>Feedback insights could not be loaded.</p>
              ) : analytics?.strengths?.length ? (
                <ul>{analytics.strengths.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
              ) : (
                <p>No saved strengths to show yet.</p>
              )}
            </div>
            <div>
              <h3>Growth areas</h3>
              {dashboardError && !analytics ? (
                <p>Feedback insights could not be loaded.</p>
              ) : analytics?.areasOfImprovement?.length ? (
                <ul>
                  {analytics.areasOfImprovement.map((item, index) => (
                    <li key={`${item}-${index}`}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p>No saved improvement areas to show yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="home-panel home-preparation-panel" aria-labelledby="preparation-performance-title">
        <div className="home-section-header">
          <div>
            <span className="eyebrow-label">YOUR LEARNING ACTIVITY</span>
            <h2 className="home-section-heading" id="preparation-performance-title">Preparation performance</h2>
          </div>
          {preparation?.plan && (
            <button type="button" className="home-view-all-btn" onClick={() => navigate('/preparation')}>
              Open roadmap <BsArrowRight />
            </button>
          )}
        </div>
        {preparationLoading ? (
          <div className="home-loading-state" role="status">
            <div className="spinner-border" />
            <p className="home-loading-text">Loading your preparation activity...</p>
          </div>
        ) : preparationError ? (
          <div className="home-data-error" role="alert">
            <p>{preparationError}</p>
            <button type="button" onClick={loadPreparation}>Try again</button>
          </div>
        ) : !preparation?.plan ? (
          <div className="home-preparation-empty">
            <span className="home-empty-icon"><BsCalendarCheck /></span>
            <div>
              <h3>No saved preparation roadmap yet</h3>
              <p>Create a technology-learning plan to track topics, learning tasks, practice evidence, and readiness separately.</p>
            </div>
            <button type="button" className="home-empty-cta-btn" onClick={() => navigate('/preparation')}>
              Create a plan <BsArrowRight />
            </button>
          </div>
        ) : (
          <>
            <div className="home-preparation-context">
              <strong>{preparation.plan.title}</strong>
              <span>{preparation.plan.companyName} · {preparation.plan.jobRole} · Version {preparation.plan.planVersion}</span>
            </div>
            <div className="home-preparation-stats">
              <article>
                <span>Tasks completed</span>
                <strong>{preparation.progress?.completedTasks || 0}<small> / {preparation.progress?.totalTasks || 0}</small></strong>
              </article>
              <article>
                <span>In progress</span>
                <strong>{preparation.progress?.inProgressTasks || 0}</strong>
              </article>
              <article>
                <span>Recorded practice</span>
                <strong>{preparation.progress?.planPractice?.attempted || 0}</strong>
              </article>
              <article>
                <span>Timed practice</span>
                <strong>{((preparation.progress?.planPractice?.timeSpentSeconds || 0) / 3600).toFixed(1)}<small> h</small></strong>
              </article>
              <article>
                <span>Readiness</span>
                <strong className="home-preparation-readiness">
                  {preparation.readiness?.score === null || preparation.readiness?.score === undefined
                    ? 'Not enough data'
                    : `${preparation.readiness.score}/100`}
                </strong>
                <small className={`home-readiness-status readiness-${preparation.readiness?.status || 'not_enough_data'}`}>
                  {(preparation.readiness?.status || 'not_enough_data').replaceAll('_', ' ')}
                </small>
              </article>
            </div>
            <p className="home-preparation-disclaimer">
              Completed tasks measure learning activity, not mastery. Readiness is based on recorded practice and assessments; practice results are self-assessed.
            </p>
            <div className="home-preparation-grid">
              <section className="home-preparation-subpanel">
                <h3>Technology progress</h3>
                {preparation.technologies?.length ? preparation.technologies.map((technology) => (
                  <div className="home-technology-progress" key={technology.technology}>
                    <div>
                      <strong>{technology.technology}</strong>
                      <span>{technology.completedTopics} of {technology.totalTopics} topics complete</span>
                    </div>
                    <div className="home-skill-track" role="img" aria-label={`${technology.technology}: ${technology.completedTopics} of ${technology.totalTopics} topics complete`}>
                      <span style={{ width: `${technology.totalTopics ? (technology.completedTopics / technology.totalTopics) * 100 : 0}%` }} />
                    </div>
                    <div className="home-topic-status-list">
                      {technology.topics.map((topic) => (
                        <span className={`home-topic-status topic-${topic.status}`} key={topic.name}>
                          {topic.name} · {topic.status.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                )) : (
                  <p className="home-preparation-muted">This saved plan predates technology-level progress tracking.</p>
                )}
              </section>
              <section className="home-preparation-subpanel">
                <h3>Practice topics</h3>
                <div className="home-topic-insights">
                  {(preparation.topics || []).slice(0, 8).map((topic) => (
                    <div key={topic.category}>
                      <span>{topic.category.replaceAll('_', ' ')}</span>
                      <small>{topic.attempts} attempts · {topic.accuracyPercentage === null ? topic.status.replaceAll('_', ' ') : `${topic.accuracyPercentage}%`}</small>
                    </div>
                  ))}
                </div>
                <p className="home-preparation-muted">Topics with limited attempts are treated as insufficient evidence, not weaknesses.</p>
              </section>
              <section className="home-preparation-subpanel home-preparation-activity">
                <h3>Preparation activity · last 30 days</h3>
                {preparation.activityTimeline?.some((day) => day.tasksStarted || day.tasksCompleted || day.practiceAttempts) ? (
                  <div className="home-activity-days">
                    {preparation.activityTimeline
                      .filter((day) => day.tasksStarted || day.tasksCompleted || day.practiceAttempts)
                      .slice(-7)
                      .reverse()
                      .map((day) => (
                        <div key={day.date}>
                          <time dateTime={day.date}>{formatDate(`${day.date}T00:00:00Z`)}</time>
                          <span>{day.tasksStarted} started · {day.tasksCompleted} completed · {day.practiceAttempts} attempts</span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="home-preparation-muted">Activity will appear when you start a learning task or record a practice attempt.</p>
                )}
              </section>
            </div>
          </>
        )}
      </section>

      <section className="home-recent-section">
        <div className="home-section-header">
          <div>
            <span className="eyebrow-label">YOUR COMPLETED PRACTICE</span>
            <h2 className="home-section-heading">Recent interviews</h2>
          </div>
          {recentInterviews.length > 0 && (
            <button className="home-view-all-btn" onClick={() => navigate('/history')}>
              See all <BsArrowRight />
            </button>
          )}
        </div>

        {loading ? (
          <div className="home-loading-state">
            <div className="spinner-border" role="status" />
            <p className="home-loading-text">Loading your interviews...</p>
          </div>
        ) : dashboardError && !analytics ? (
          <div className="home-data-error" role="alert">
            <p>{dashboardError}</p>
            <button type="button" onClick={() => loadAnalytics()}>
              Try again
            </button>
          </div>
        ) : recentInterviews.length === 0 ? (
          <div className="home-empty-state">
            <span className="home-empty-icon"><BsChatSquareTextFill /></span>
            <h3 className="home-empty-heading">Your completed interviews will appear here.</h3>
            <p className="home-empty-text">
              Review your role, completion date, score and saved feedback in one place.
            </p>
            <button className="home-empty-cta-btn" onClick={() => navigate('/setup')}>
              Start your first session <BsArrowRight />
            </button>
          </div>
        ) : (
          <div className="home-interviews-grid">
            {recentInterviews.map((interview) => {
              const displayInterview = {
                ...interview,
                createdAt: interview.completedAt || interview.createdAt,
              };
              return (
                <div className="home-recent-card" key={interview._id}>
                  <InterviewCard
                    interview={displayInterview}
                    onClick={() => handleCardClick(interview)}
                    onDelete={handleDelete}
                  />
                  {interview.hasFeedback ? (
                    <button
                      type="button"
                      className="home-view-feedback-btn"
                      onClick={() => navigate(`/feedback/${interview._id}`)}
                    >
                      View detailed feedback <BsArrowRight />
                    </button>
                  ) : (
                    <p className="home-feedback-pending">Detailed feedback is not available yet.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default HomePage;
