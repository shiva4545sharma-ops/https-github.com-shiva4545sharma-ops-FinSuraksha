import { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { ProgressProvider } from './context/ProgressContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ListenAndLearnMode } from './components/ListenAndLearnMode';
import { HomeDashboard } from './pages/HomeDashboard';
import { LearningDashboardPage } from './pages/LearningDashboardPage';
import { BankingPage } from './pages/BankingPage';
import { DigitalPaymentsPage } from './pages/DigitalPaymentsPage';
import { FinancialLiteracyPage } from './pages/FinancialLiteracyPage';
import { CyberSafetyPage } from './pages/CyberSafetyPage';
import { CyberAlertsPage } from './pages/CyberAlertsPage';
import { LearnToEarnPage } from './pages/LearnToEarnPage';
import { WatchAndLearnPage } from './pages/WatchAndLearnPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { AboutPage } from './pages/AboutPage';
import {
  PAGE_PATHS,
  resolvePageFromPath,
  type PageId
} from './types/navigation';
import { stopSpeaking } from './services/textToSpeechService';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(() =>
    typeof window !== 'undefined'
      ? resolvePageFromPath(window.location.pathname)
      : 'home'
  );
  const [listenModeOpen, setListenModeOpen] = useState(false);
  const [saathiInitialTopic, setSaathiInitialTopic] = useState<string | undefined>(
    undefined
  );
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      stopSpeaking();
      setCurrentPage(resolvePageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (page: PageId, topic?: string) => {
    stopSpeaking();
    setSaathiInitialTopic(topic);
    if (page !== 'cyber-alerts') {
      setSelectedAlertId(null);
    }
    setCurrentPage(page);
    const targetPath = PAGE_PATHS[page];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCyberAlert = (alertId: string) => {
    setSelectedAlertId(alertId);
    navigate('cyber-alerts');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <LearningDashboardPage
            onNavigate={navigate}
            onOpenAlert={openCyberAlert}
          />
        );
      case 'banking':
        return <BankingPage onNavigate={navigate} />;
      case 'digital-payments':
        return <DigitalPaymentsPage onNavigate={navigate} />;
      case 'financial-literacy':
        return <FinancialLiteracyPage onNavigate={navigate} />;
      case 'cyber-safety':
        return <CyberSafetyPage onNavigate={navigate} />;
      case 'cyber-alerts':
        return (
          <CyberAlertsPage
            onNavigate={navigate}
            initialAlertId={selectedAlertId}
            onClearInitialAlert={() => setSelectedAlertId(null)}
          />
        );
      case 'learn-to-earn':
        return <LearnToEarnPage onNavigate={navigate} />;
      case 'watch-and-learn':
        return <WatchAndLearnPage onNavigate={navigate} />;
      case 'voice-assistant':
        return (
          <VoiceAssistantPage
            onNavigate={navigate}
            initialTopic={saathiInitialTopic}
          />
        );
      case 'about':
        return <AboutPage onNavigate={navigate} />;
      case 'home':
      default:
        return (
          <HomeDashboard
            onNavigate={navigate}
            onOpenListenMode={() => setListenModeOpen(true)}
            onOpenAlert={openCyberAlert}
          />
        );
    }
  };

  return (
    <AuthProvider>
      <PreferencesProvider>
        <ProgressProvider>
          <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
            <Navbar
              currentPage={currentPage}
              onNavigate={navigate}
              onOpenSaathi={() => navigate('voice-assistant')}
            />

            <main id="main-content" className="flex-1">
              {renderPage()}
            </main>

            <Footer onNavigate={navigate} />

            {listenModeOpen && (
              <ListenAndLearnMode
                onClose={() => {
                  stopSpeaking();
                  setListenModeOpen(false);
                }}
                onAskSaathi={(topic) => {
                  setListenModeOpen(false);
                  navigate('voice-assistant', topic);
                }}
              />
            )}
          </div>
        </ProgressProvider>
      </PreferencesProvider>
    </AuthProvider>
  );
}
