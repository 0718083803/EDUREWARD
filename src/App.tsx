import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { LearnerProvider } from './hooks/useLearner';
import { LanguageProvider } from './hooks/useI18n';
import { BackendStatusProvider } from './hooks/useBackendStatus';
import { AppLayout } from './layouts/AppLayout';
import { LearnerHome } from './pages/LearnerHome';
import { CampaignDetail } from './pages/CampaignDetail';
import { LessonPage } from './pages/LessonPage';
import { AssessmentPage } from './pages/AssessmentPage';
import { ResultPage } from './pages/ResultPage';
import { RewardsPage } from './pages/RewardsPage';
import { SponsorDashboard } from './pages/SponsorDashboard';
import { DownloadsPage } from './pages/DownloadsPage';
import { OfflineLessonPage } from './pages/OfflineLessonPage';
import { CommunityFundPage } from './pages/CommunityFundPage';
import { BecomeSponsorPage } from './pages/BecomeSponsorPage';
import { AdminPage } from './pages/AdminPage';
import { SponsorCampaignCreatePage } from './pages/SponsorCampaignCreatePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-5xl font-extrabold text-ink-200">404</p>
      <h1 className="mt-2 text-xl font-bold text-ink-900">Page not found</h1>
      <p className="mt-1 text-sm text-ink-500">The page you are looking for does not exist in this prototype.</p>
      <Link to="/" className="mt-5 inline-flex rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white">
        Back to campaigns
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <BackendStatusProvider>
        <LearnerProvider>
          <ScrollToTop />
          <AppLayout>
            <Routes>
              <Route path="/" element={<LearnerHome />} />
              <Route path="/campaigns/:campaignId" element={<CampaignDetail />} />
              <Route path="/campaigns/:campaignId/lesson" element={<LessonPage />} />
              <Route path="/campaigns/:campaignId/pre" element={<AssessmentPage phase="PRE" />} />
              <Route path="/campaigns/:campaignId/post" element={<AssessmentPage phase="POST" />} />
              <Route path="/campaigns/:campaignId/result" element={<ResultPage />} />
              <Route path="/my-rewards" element={<RewardsPage />} />
              <Route path="/downloads" element={<DownloadsPage />} />
              <Route path="/offline/:lessonId" element={<OfflineLessonPage />} />
              <Route path="/sponsor" element={<SponsorDashboard />} />
              <Route path="/community-fund" element={<CommunityFundPage />} />
              <Route path="/become-a-sponsor" element={<BecomeSponsorPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/sponsor/new" element={<SponsorCampaignCreatePage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppLayout>
        </LearnerProvider>
      </BackendStatusProvider>
    </LanguageProvider>
  );
}
