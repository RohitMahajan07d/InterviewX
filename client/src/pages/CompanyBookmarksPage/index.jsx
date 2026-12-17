import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BsArrowLeft, BsBookmark, BsBookmarkFill, BsCheckCircleFill } from 'react-icons/bs';
import toast from 'react-hot-toast';
import { getBookmarks, removeBookmark } from '../../services/companyPreparationService.js';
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

function CompanyBookmarksPage() {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [removingId, setRemovingId] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getBookmarks()
      .then((data) => {
        if (active) setBookmarks(data.filter((bookmark) => bookmark.questionId));
      })
      .catch((requestError) => {
        if (active) setError(getRequestErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  const handleRemove = async (questionId) => {
    setRemovingId(questionId);
    try {
      await removeBookmark(questionId);
      setBookmarks((current) => current.filter((bookmark) => String(bookmark.questionId?._id) !== String(questionId)));
      toast.success('Removed from saved questions');
    } catch (requestError) {
      toast.error(getRequestErrorMessage(requestError));
    } finally {
      setRemovingId('');
    }
  };

  return (
    <main className="company-hub-page company-bookmarks-page">
      <Link to="/company-preparation" className="company-back-link"><BsArrowLeft /> Company Preparation Hub</Link>
      <header className="company-library-header">
        <span className="company-eyebrow">YOUR PERSONAL COLLECTION</span>
        <h1>Saved questions</h1>
        <p>Questions you bookmarked are saved to your account.</p>
      </header>

      {loading ? (
        <div className="question-card-list" role="status" aria-label="Loading saved questions">
          {Array.from({ length: 3 }, (_, index) => <div className="question-skeleton" key={index}><i /><i /><i /></div>)}
        </div>
      ) : error ? (
        <div className="company-state company-state-error" role="alert">
          <span className="company-state-icon">!</span>
          <h2>Saved questions are unavailable</h2>
          <p>{error}</p>
          <button type="button" className="company-button company-button-primary" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>
      ) : bookmarks.length === 0 ? (
        <div className="company-state">
          <BsBookmark className="company-state-symbol" />
          <h2>No saved questions yet</h2>
          <p>When you bookmark a question, you&apos;ll find it here.</p>
          <Link className="company-button company-button-primary" to="/company-preparation">Explore companies</Link>
        </div>
      ) : (
        <div className="question-card-list">
          {bookmarks.map((bookmark) => {
            const question = bookmark.questionId;
            const company = question.companyId;
            return (
              <article className="question-card" key={bookmark._id}>
                <div className="question-card-main">
                  <div className="question-card-tags">
                    <span className={`question-provenance provenance-${question.provenance}`}>
                      {formatLabel(question.provenance, QUESTION_PROVENANCE_LABELS)}
                    </span>
                    <span className={`question-verification verification-${question.verificationStatus || 'unknown'}`}>
                      {VERIFICATION_STATUS_LABELS[question.verificationStatus] || 'Verification status unavailable'}
                    </span>
                    <span className="question-meta-chip">{formatLabel(question.difficulty, DIFFICULTY_LABELS)}</span>
                    {bookmark.practicedAt && <span className="bookmark-practiced-tag"><BsCheckCircleFill /> Practiced</span>}
                  </div>
                  <h3>{question.title}</h3>
                  <p>{question.description || 'No additional description provided.'}</p>
                  <div className="question-card-meta">
                    <span>{company?.name || 'Company'}</span>
                    <span>{question.jobRole}</span>
                    <span>{formatLabel(question.category, QUESTION_CATEGORY_LABELS)}</span>
                    <span>{formatLabel(question.interviewRound, INTERVIEW_ROUND_LABELS)}</span>
                  </div>
                </div>
                <div className="bookmark-card-actions">
                  <button
                    type="button"
                    className="company-button company-button-secondary"
                    onClick={() => navigate(`/company-preparation/questions/${encodeURIComponent(question._id)}`)}
                  >
                    Open question
                  </button>
                  <button
                    type="button"
                    className="company-button company-button-bookmarked"
                    onClick={() => handleRemove(question._id)}
                    disabled={removingId === String(question._id)}
                    aria-label={`Remove ${question.title} from saved questions`}
                  >
                    <BsBookmarkFill /> {removingId === String(question._id) ? 'Removing…' : 'Remove'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default CompanyBookmarksPage;
