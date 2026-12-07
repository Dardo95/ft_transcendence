import { Globe } from 'lucide-react';
import { useLanguage } from '../../locales/useLanguage';
import type { SupportedLanguage } from '../../locales/translations';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Button } from '../ui/button';
import { UI } from '@/components/layout/layoutStyles';

const LANGUAGES: SupportedLanguage[] = ['es', 'en', 'it'];

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="lg" className={UI.chrome.langTrigger}>
          <Globe className={UI.chrome.langIcon} aria-hidden="true" />
          <span className="text-xs tracking-widest uppercase">{language}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={4}
        className={UI.chrome.langMenu}
      >
        {LANGUAGES.map((lang) => {
          const isSelected = language === lang;

          return (
            <Button
              key={lang}
              type="button"
              size="sm"
              variant={isSelected ? 'default' : 'ghost'}
              onClick={() => setLanguage(lang)}
              className={UI.chrome.langOption}
            >
              {lang}
            </Button>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
