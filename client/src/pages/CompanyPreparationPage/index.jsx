import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsArrowRight,
  BsBookmark,
  BsBuildings,
  BsSearch,
} from 'react-icons/bs';
import toast from 'react-hot-toast';
import {
  getCompanies,
  getCompany,
  getCompanyQuestions,
} from '../../services/companyPreparationService.js';
import {
  COMPANY_LIBRARY_CATEGORY_OPTIONS,
  COMPANY_LIBRARY_JOB_ROLES,
  COMPANY_LIBRARY_ROUND_OPTIONS,
  COMPANY_LIBRARY_SORT_OPTIONS,
  INTERVIEW_ROUND_LABELS,
  QUESTION_CATEGORY_LABELS,
  QUESTION_PROVENANCE_LABELS,
  VERIFICATION_STATUS_LABELS,
  getRequestErrorMessage,
} from '../../constants/companyPreparation.js';
import './index.css';

const PAGE_SIZE = 12;
const formatLabel = (value, labels) => labels[value] || value || 'Not specified';
const getCompanyInitials = (name) =>
  name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();

function LoadingCards({ count = 6 }) {
  return (
    <div className="company-card-grid" aria-label="Loading companies">
      {Array.from({ length: count }, (_, index) => (
        <div className="company-skeleton" key={index} aria-hidden="true">
          <span />
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="company-state company-state-error" role="alert">
      <span className="company-state-icon">!</span>
      <h2>We couldn&apos;t load this page</h2>
      <p>{message}</p>
      <button type="button" className="company-button company-button-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

function CompanyPreparationPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [company, setCompany] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState({
    role: '',
    category: '',
    round: '',
    sort: 'newest',
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (slug) return;
    let active = true;
    setLoading(true);
    setError('');
    getCompanies()
      .then((data) => {
        if (active) setCompanies(data);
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
  }, [slug, retry]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      getCompany(slug),
      getCompanyQuestions(slug, {
        role: filters.role || undefined,
        category: filters.category || undefined,
        round:
          COMPANY_LIBRARY_ROUND_OPTIONS.find((option) => option.value === filters.round)
            ?.apiValue || undefined,
        search: debouncedSearch || undefined,
        sort: filters.sort,
        page,
        limit: PAGE_SIZE,
      }),
    ])
      .then(([companyData, result]) => {
        if (!active) return;
        setCompany(companyData);
        setQuestions(result.questions);
        setPagination(result.pagination);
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
  }, [slug, filters, debouncedSearch, page, retry]);

  const changeFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const retryLoad = useCallback(() => setRetry((count) => count + 1), []);
  const hasActiveFilters = Boolean(
    debouncedSearch || filters.role || filters.category || filters.round
  );

  if (!slug) {
    return (
      <main className="company-hub-page">
        <header className="company-hub-header">
          <div>
            <span className="company-eyebrow">YOUR NEXT OPPORTUNITY, PREPPED</span>
            <h1>Company Preparation Hub</h1>
            <p>Explore company-focused practice questions, built for your next interview.</p>
          </div>
          <Link className="company-button company-button-secondary" to="/company-preparation/bookmarks">
            <BsBookmark /> Saved questions
          </Link>
        </header>

        <section className="company-hub-hero">
          <span className="company-hero-mark"><BsBuildings /></span>
          <div>
            <span className="company-hero-kicker">PRACTICE WITH PURPOSE</span>
            <h2>Choose a company to get started</h2>
            <p>Browse clearly labeled practice material and candidate-reported questions when verified content is available.</p>
          </div>
          <span className="company-hero-orbit" aria-hidden="true" />
        </section>

        <div className="company-section-heading">
          <div>
            <h2>Explore companies</h2>
            <p>Company options are loaded from InterviewX.</p>
          </div>
          {!loading && !error && <span className="company-count">{companies.length} available</span>}
        </div>

        {loading ? <LoadingCards /> : error ? (
          <ErrorState message={error} onRetry={retryLoad} />
        ) : companies.length === 0 ? (
          <div className="company-state">
            <BsBuildings className="company-state-symbol" />
            <h2>No companies are available yet</h2>
            <p>Active company profiles will appear here when they become available.</p>
          </div>
        ) : (
          <div className="company-card-grid">
            {companies.map((item) => (
              <button
                type="button"
                className="company-card"
                key={item._id || item.slug}
                onClick={() => navigate(`/company-preparation/companies/${encodeURIComponent(item.slug)}`)}
                aria-label={`Browse ${item.name} questions`}
              >
                <span className="company-card-avatar">{getCompanyInitials(item.name)}</span>
                <span className="company-card-copy">
                  <strong>{item.name}</strong>
                  <small>Interview question library</small>
                </span>
                <span className="company-card-arrow"><BsArrowRight /></span>
              </button>
            ))}
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="company-hub-page">
      <div className="company-breadcrumb-row">
        <Link to="/company-preparation" className="company-back-link"><BsArrowLeft /> All companies</Link>
        <Link to="/company-preparation/bookmarks" className="company-button company-button-secondary">
          <BsBookmark /> Saved questions
        </Link>
      </div>

      <header className="company-library-header">
        <span className="company-eyebrow">COMPANY QUESTION LIBRARY</span>
        <h1>{company?.name || 'Company questions'}</h1>
        <p>Browse published practice material. Each item is labeled by its source and verification status.</p>
      </header>

      <section className="company-filter-panel" aria-label="Question filters">
        <label className="company-search">
          <BsSearch aria-hidden="true" />
          <span className="visually-hidden">Search questions</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search questions..."
          />
        </label>
        <label className="company-filter">
        <span>Job role</span>
        <select value={filters.role} onChange={(event) => changeFilter('role', event.target.value)}>
          <option value="">All roles</option>
          {COMPANY_LIBRARY_JOB_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
        </select>
        </label>
        <label className="company-filter">
          <span>Category</span>
          <select value={filters.category} onChange={(event) => changeFilter('category', event.target.value)}>
            <option value="">All categories</option>
          {COMPANY_LIBRARY_CATEGORY_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="company-filter">
          <span>Interview round</span>
          <select value={filters.round} onChange={(event) => changeFilter('round', event.target.value)}>
            <option value="">All rounds</option>
          {COMPANY_LIBRARY_ROUND_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="company-filter company-filter-sort">
          <span>Sort by</span>
          <select value={filters.sort} onChange={(event) => changeFilter('sort', event.target.value)}>
          {COMPANY_LIBRARY_SORT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </section>

      <div className="company-results-heading">
        <div>
          <h2>Questions</h2>
          {!loading && !error && <p>{pagination.total} published question{pagination.total === 1 ? '' : 's'}</p>}
        </div>
        <button
          type="button"
          className="company-reset-filters"
          onClick={() => {
            setSearch('');
            setFilters({ role: '', category: '', round: '', sort: 'newest' });
            setPage(1);
          }}
        >
          Clear filters
        </button>
      </div>

      {loading ? (
        <div className="question-card-list" role="status" aria-label="Loading questions">
          {Array.from({ length: 4 }, (_, index) => <div className="question-skeleton" key={index}><i /><i /><i /></div>)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={retryLoad} />
      ) : questions.length === 0 ? (
        <div className="company-state company-question-empty">
          <BsSearch className="company-state-symbol" />
          <h2>{hasActiveFilters ? 'No matching questions' : 'No published questions yet'}</h2>
          <p>
            {hasActiveFilters
              ? 'Try another search or clear some filters.'
              : 'No approved question records are available for this company yet. Questions will appear after legitimate content is added and published.'}
          </p>
        </div>
      ) : (
        <>
          <div className="question-card-list">
            {questions.map((question) => (
              <article className="question-card" key={question._id}>
                <div className="question-card-main">
                  <div className="question-card-tags">
                    <span className={`question-provenance provenance-${question.provenance}`}>
                      {formatLabel(question.provenance, QUESTION_PROVENANCE_LABELS)}
                    </span>
                    <span className={`question-verification verification-${question.verificationStatus || 'unknown'}`}>
                      {VERIFICATION_STATUS_LABELS[question.verificationStatus] || 'Verification status unavailable'}
                    </span>
                    <span className="question-meta-chip">{formatLabel(question.category, QUESTION_CATEGORY_LABELS)}</span>
                  </div>
                  <h3>{question.title}</h3>
                  <p>{question.description || 'No additional description provided.'}</p>
                  <div className="question-card-meta">
                    <span>{question.jobRole}</span>
                    <span>{formatLabel(question.interviewRound, INTERVIEW_ROUND_LABELS)}</span>
                  </div>
                </div>
                <Link
                  className="company-button company-button-primary question-view-link"
                  to={`/company-preparation/questions/${encodeURIComponent(question._id)}`}
                >
                  View question <BsArrowRight />
                </Link>
              </article>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav className="company-pagination" aria-label="Question pages">
              <button
                type="button"
                className="company-button company-button-secondary"
                onClick={() => setPage((current) => current - 1)}
                disabled={page <= 1 || loading}
              >
                <BsArrowLeft /> Previous
              </button>
              <span>Page {pagination.page} of {pagination.totalPages}</span>
              <button
                type="button"
                className="company-button company-button-secondary"
                onClick={() => setPage((current) => current + 1)}
                disabled={page >= pagination.totalPages || loading}
              >
                Next <BsArrowRight />
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}

export default CompanyPreparationPage;
