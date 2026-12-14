import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import type { PageId } from '../types/navigation';
import { EmergencyBanner } from '../components/EmergencyBanner';
import { VoiceAssistant } from '../components/VoiceAssistant';

interface VoiceAssistantPageProps {
  onNavigate: (page: PageId) => void;
  initialTopic?: string;
}

export function VoiceAssistantPage({
  onNavigate,
  initialTopic
}: VoiceAssistantPageProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-12 pb-0">
      <div className="mx-auto max-w-6xl space-y-6 px-4 pt-10 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#164b78] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('common.backToHome')}</span>
        </button>

        <VoiceAssistant initialTopic={initialTopic} />
      </div>

      <EmergencyBanner />
    </div>
  );
}
