import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsBookmark,
  BsBookmarkFill,
  BsCheckCircleFill,
  BsClock,
} from 'react-icons/bs';
import toast from 'react-hot-toast';
import {
  addBookmark,
  getBookmarks,
  getQuestion,
  markPracticed,
  removeBookmark,
} from '../../services/companyPreparationService.js';
import {
  DIFFICULTY_LABELS,
  INTERVIEW_ROUND_LABELS,
  QUESTION_CATEGORY_LABELS,
  QUESTION_PROVENANCE_LABELS,
  VERIFICATION_STATUS_LABELS,
  getRequestErrorMessage,
} from '../../constants/companyPreparation.js';
import '../CompanyPreparationPage/index.css';
import './index.css';

const formatLabel = (value, labels) => labels[value] || value || 'Not specified';

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
};

function CompanyQuestionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [bookmarkLoading, setBookmarkLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [practicedAt, setPracticedAt] = useState(null);
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setBookmarkLoading(true);
    setError('');
    Promise.all([getQuestion(id), getBookmarks()])
      .then(([questionData, bookmarkData]) => {
        if (!active) return;
        const record = bookmarkData.find((item) => String(item.questionId?._id) === String(id));
        setQuestion(questionData);
        setIsBookmarked(Boolean(record?.isBookmarked));
        setPracticedAt(record?.practicedAt || null);
      })
      .catch((requestError) => {
        if (active) setError(getRequestErrorMessage(requestError));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setBookmarkLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  const toggleBookmark = async () => {
    setActionLoading('bookmark');
    try {
      if (isBookmarked) {
        await removeBookmark(id);
        setIsBookmarked(false);
        toast.success('Removed from saved questions');
      } else {
        await addBookmark(id);
        setIsBookmarked(true);
        toast.success('Question saved');
      }
    } catch (requestError) {
      toast.error(getRequestErrorMessage(requestError));
    } finally {
      setActionLoading('');
    }
  };

  const handlePractice = async () => {
    setActionLoading('practice');
    try {
      const result = await markPracticed(id);
      setPracticedAt(result.practicedAt);
      toast.success('Practice recorded');
    } catch (requestError) {
      toast.error(getRequestErrorMessage(requestError));
    } finally {
      setActionLoading('');
    }
  };

  if (loading) {
    return (
      <main className="company-detail-page">
        <div className="question-detail-skeleton" role="status" aria-label="Loading question">
          <i /><i /><i /><i /><i />
        </div>
      </main>
    );
  }

  if (error || !question) {
    return (
      <main className="company-detail-page">
        <div className="company-state company-state-error" role="alert">
          <span className="company-state-icon">!</span>
          <h2>Question unavailable</h2>
          <p>{error || 'This question could not be found.'}</p>
          <button type="button" className="company-button company-button-primary" onClick={() => setRetry((value) => value + 1)}>
            Try again
          </button>
          <button type="button" className="company-detail-back-button" onClick={() => navigate(-1)}>
            Go back
          </button>
        </div>
      </main>
    );
  }

  const company = question.companyId;
  const reportedDate = formatDate(question.reportedAt);

  return (
    <main className="company-detail-page">
      <div className="company-detail-topbar">
        <Link
          to={company?.slug ? `/company-preparation/companies/${encodeURIComponent(company.slug)}` : '/company-preparation'}
          className="company-back-link"
        >
          <BsArrowLeft /> Back to {company?.name || 'company library'}
        </Link>
        <Link to="/company-preparation/bookmarks" className="company-button company-button-secondary">
          <BsBookmark /> Saved questions
        </Link>
      </div>

      <article className="company-question-detail">
        <div className="detail-provenance-row">
          <span className={`question-provenance provenance-${question.provenance}`}>
            {formatLabel(question.provenance, QUESTION_PROVENANCE_LABELS)}
          </span>
          <span className={`question-verification verification-${question.verificationStatus || 'unknown'}`}>
            {VERIFICATION_STATUS_LABELS[question.verificationStatus] || 'Verification status unavailable'}
          </span>
          <span className="question-meta-chip">{formatLabel(question.difficulty, DIFFICULTY_LABELS)}</span>
        </div>
        <h1>{question.title}</h1>
        <div className="company-detail-meta">
          <span>{company?.name || 'Company'}</span>
          <span>{question.jobRole}</span>
          <span>{formatLabel(question.interviewRound, INTERVIEW_ROUND_LABELS)}</span>
          <span>{formatLabel(question.category, QUESTION_CATEGORY_LABELS)}</span>
        </div>

        <section className="company-detail-section">
          <h2>Question</h2>
          <p className="question-detail-description">{question.description || 'No additional description provided.'}</p>
        </section>

        {(question.sourceReference || reportedDate) && (
          <section className="company-source-panel" aria-label="Question source">
            <div className="company-source-icon"><BsClock /></div>
            <div>
              <strong>Source details</strong>
              {reportedDate && <p>Reported interview date: {reportedDate}</p>}
              {question.sourceReference && <p>Reference: {question.sourceReference}</p>}
            </div>
          </section>
        )}

        <section className="company-detail-section">
          <h2>Answer or solution</h2>
          {question.answer ? (
            <div className="company-detail-content">{question.answer}</div>
          ) : (
            <p className="company-detail-missing">No solution has been published for this question yet.</p>
          )}
        </section>

        <section className="company-detail-section">
          <h2>Explanation</h2>
          {question.explanation ? (
            <div className="company-detail-content">{question.explanation}</div>
          ) : (
            <p className="company-detail-missing">No explanation has been published for this question yet.</p>
          )}
        </section>

        {question.concepts?.length > 0 && (
          <section className="company-detail-section">
            <h2>Relevant concepts</h2>
            <div className="company-concept-list">
              {question.concepts.map((concept) => <span key={concept}>{concept}</span>)}
            </div>
          </section>
        )}

        <footer className="company-detail-actions">
          <button
            type="button"
            className={`company-button ${isBookmarked ? 'company-button-bookmarked' : 'company-button-secondary'}`}
            onClick={toggleBookmark}
            disabled={Boolean(actionLoading) || bookmarkLoading}
            aria-pressed={isBookmarked}
          >
            {isBookmarked ? <BsBookmarkFill /> : <BsBookmark />}
            {isBookmarked ? 'Remove bookmark' : 'Save question'}
          </button>
          <button
            type="button"
            className={`company-button ${practicedAt ? 'company-button-practiced' : 'company-button-primary'}`}
            onClick={handlePractice}
            disabled={Boolean(actionLoading)}
          >
            <BsCheckCircleFill />
            {actionLoading === 'practice' ? 'Saving…' : practicedAt ? 'Practice recorded' : 'Mark as practiced'}
          </button>
          {practicedAt && <span className="company-practice-date">Last practiced {formatDate(practicedAt) || 'recently'}</span>}
        </footer>
        <p className="company-detail-disclaimer">
          Practice tracking records that you attempted this question; it does not assess mastery.
        </p>
      </article>
    </main>
  );
}

export default CompanyQuestionDetailPage;
