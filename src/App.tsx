import { useEffect, useState } from 'react';
import { PreferencesProvider } from './context/PreferencesContext';
import { ProgressProvider } from './context/ProgressContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { VoicePlaceholderModal } from './components/VoicePlaceholderModal';
import { HomeDashboard } from './pages/HomeDashboard';
import { BankingPage } from './pages/BankingPage';
import { DigitalPaymentsPage } from './pages/DigitalPaymentsPage';
import { FinancialLiteracyPage } from './pages/FinancialLiteracyPage';
import { CyberSafetyPage } from './pages/CyberSafetyPage';
import { LearnToEarnPage } from './pages/LearnToEarnPage';
import { WatchAndLearnPage } from './pages/WatchAndLearnPage';
import { AboutPage } from './pages/AboutPage';
import {
  PAGE_PATHS,
  resolvePageFromPath,
  type PageId
} from './types/navigation';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(() =>
    typeof window !== 'undefined'
      ? resolvePageFromPath(window.location.pathname)
      : 'home'
  );
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPage(resolvePageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (page: PageId) => {
    setCurrentPage(page);
    const targetPath = PAGE_PATHS[page];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'banking':
        return <BankingPage onNavigate={navigate} />;
      case 'digital-payments':
        return <DigitalPaymentsPage onNavigate={navigate} />;
      case 'financial-literacy':
        return <FinancialLiteracyPage onNavigate={navigate} />;
      case 'cyber-safety':
        return <CyberSafetyPage onNavigate={navigate} />;
      case 'learn-to-earn':
        return <LearnToEarnPage onNavigate={navigate} />;
      case 'watch-and-learn':
        return <WatchAndLearnPage onNavigate={navigate} />;
      case 'about':
        return <AboutPage onNavigate={navigate} />;
      case 'home':
      default:
        return <HomeDashboard onNavigate={navigate} />;
    }
  };

  return (
    <PreferencesProvider>
      <ProgressProvider>
        <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
          <Navbar
            currentPage={currentPage}
            onNavigate={navigate}
            onOpenVoiceModal={() => setVoiceModalOpen(true)}
          />

          <main id="main-content" className="flex-1">
            {renderPage()}
          </main>

          <Footer onNavigate={navigate} />

          <VoicePlaceholderModal
            open={voiceModalOpen}
            onClose={() => setVoiceModalOpen(false)}
          />
        </div>
      </ProgressProvider>
    </PreferencesProvider>
  );
}
