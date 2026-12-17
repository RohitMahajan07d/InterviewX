import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import InterviewSetupPage from './pages/InterviewSetupPage';
import InterviewPage from './pages/InterviewPage';
import FeedbackPage from './pages/FeedbackPage';
import HistoryPage from './pages/HistoryPage';
import CompanyPreparationPage from './pages/CompanyPreparationPage';
import CompanyQuestionDetailPage from './pages/CompanyQuestionDetailPage';
import CompanyBookmarksPage from './pages/CompanyBookmarksPage';
import PreparationPlannerPage from './pages/PreparationPlannerPage';

function AppLayout({ children }) {
  const { pathname } = useLocation();
  const isInterview = pathname.startsWith('/interview/');

  return (
    <ProtectedRoute>
      <div className={`workspace-layout ${isInterview ? 'workspace-layout-interview' : ''}`}>
        <Navbar />
        <main className="workspace-main">{children}</main>
      </div>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <div className="app-shell">
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/" element={<AppLayout><HomePage /></AppLayout>} />
        <Route path="/setup" element={<AppLayout><InterviewSetupPage /></AppLayout>} />
        <Route path="/interview/:id" element={<AppLayout><InterviewPage /></AppLayout>} />
        <Route path="/feedback/:id" element={<AppLayout><FeedbackPage /></AppLayout>} />
        <Route path="/history" element={<AppLayout><HistoryPage /></AppLayout>} />
        <Route path="/company-preparation" element={<AppLayout><CompanyPreparationPage /></AppLayout>} />
        <Route path="/company-preparation/companies/:slug" element={<AppLayout><CompanyPreparationPage /></AppLayout>} />
        <Route path="/company-preparation/questions/:id" element={<AppLayout><CompanyQuestionDetailPage /></AppLayout>} />
        <Route path="/company-preparation/bookmarks" element={<AppLayout><CompanyBookmarksPage /></AppLayout>} />
        <Route path="/preparation" element={<AppLayout><PreparationPlannerPage /></AppLayout>} />
        <Route path="/preparation/:planId" element={<AppLayout><PreparationPlannerPage /></AppLayout>} />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default App;