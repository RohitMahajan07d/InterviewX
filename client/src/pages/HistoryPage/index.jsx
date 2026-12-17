import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getHistory,
  deleteHistoryItem,
  clearHistory,
} from '../../services/historyService.js';
import InterviewCard from '../../components/InterviewCard';
import { MdDeleteSweep } from 'react-icons/md';
import { BsClipboardData } from 'react-icons/bs';
import toast from 'react-hot-toast';
import './index.css';

function HistoryPage() {
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEntries, setTotalEntries] = useState(0);

  const ITEMS_PER_PAGE = 8;

 useEffect(() => {
  let isCurrentRequest = true;
  const loadHistory = async () => {
    setLoading(true);
    setHistoryError('');
    try {
      const data = await getHistory(page, ITEMS_PER_PAGE);
      if (!isCurrentRequest) return;
      setInterviews(data.entries);
      setTotalPages(data.totalPages);
      setTotalEntries(data.totalEntries);
    } catch (error) {
      if (!isCurrentRequest) return;
      setHistoryError('We could not load your interview history.');
      toast.error(error.response?.data?.message || 'Failed to load history');
    } finally {
      if (isCurrentRequest) setLoading(false);
    }
  };

  loadHistory();
  return () => {
    isCurrentRequest = false;
  };
}, [page, retryCount]);

const handleDelete = async (id) => {
  try {
    await deleteHistoryItem(id);
    setInterviews((prev) => prev.filter((item) => item._id !== id));
    setTotalEntries((prev) => prev - 1);
    toast.success('Interview deleted');
  } catch (error) {
    toast.error('Failed to delete');
  }
};

const handleClearAll = async () => {
  if (!window.confirm('Are you sure you want to delete all interviews?'))
    return;

  try {
    await clearHistory();
    setInterviews([]);
    setTotalEntries(0);
    toast.success('All history cleared');
  } catch (error) {
    toast.error('Failed to clear history');
  }
};

const handleCardClick = (interview) => {
  if (interview.status === 'completed') {
    navigate(`/feedback/${interview._id}`);
  } else {
    navigate(`/interview/${interview._id}`);
  }
};
  return (
    <div className="history-page">
      <div className="history-container">
        <div className="history-header-row">
          <div className="history-header-left">
            <h1 className="history-heading">Interview History</h1>
            <span className="history-count-badge">
              {totalEntries} interview{totalEntries !== 1 ? 's' : ''}
            </span>
          </div>
          {interviews.length > 0 && (
            <button className="history-clear-btn" onClick={handleClearAll}>
              <MdDeleteSweep className="history-clear-icon" />
              Clear All
            </button>
          )}
        </div>

        {loading ? (
          <div className="history-loading-state" role="status" aria-live="polite">
            <div className="spinner-border spinner-border-sm" role="status" />
            <p className="history-loading-text">Loading interview history...</p>
          </div>
        ) : historyError ? (
          <div className="history-error-state" role="alert">
            <h2 className="history-empty-heading">History is unavailable</h2>
            <p className="history-empty-desc">{historyError}</p>
            <button
              className="history-start-btn"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try again
            </button>
          </div>
        ) : interviews.length === 0 ? (
          <div className="history-empty-state">
            <BsClipboardData className="history-empty-icon" />
            <h3 className="history-empty-heading">No interviews yet</h3>
            <p className="history-empty-desc">
              Your completed interviews will appear here.
            </p>
            <button
              className="history-start-btn"
              onClick={() => navigate('/setup')}
            >
              Start Your First Interview
            </button>
          </div>
        ) : (
          <>
            <div className="history-grid">
              {interviews.map((interview) => (
                <InterviewCard
                  key={interview._id}
                  interview={interview}
                  onClick={() => handleCardClick(interview)}
                  onDelete={handleDelete}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="history-pagination">
                <button
                  className={`history-page-btn ${page === 1 ? 'history-page-btn-disabled' : ''}`}
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                >
                  Previous
                </button>
                <span className="history-page-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  className={`history-page-btn ${page === totalPages ? 'history-page-btn-disabled' : ''}`}
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default HistoryPage;
