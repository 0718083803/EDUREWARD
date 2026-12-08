import { Languages } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import type { Language } from '../hooks/useI18n';
import { LANGUAGE_LABELS } from '../i18n/translations';

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, languages, t } = useI18n();

  return (
    <label className={`inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-700 ${compact ? '' : 'sm:px-3'}`}>
      <Languages size={13} className="text-brand-600" aria-hidden />
      <span className="sr-only sm:not-sr-only">{t('nav.language')}</span>
      <select
        className="bg-transparent font-semibold outline-none"
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
        aria-label={t('nav.language')}
      >
        {languages.map((languageCode) => (
          <option key={languageCode} value={languageCode}>
            {LANGUAGE_LABELS[languageCode]}
          </option>
        ))}
      </select>
    </label>
  );
}
