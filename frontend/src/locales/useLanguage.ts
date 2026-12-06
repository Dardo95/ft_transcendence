/**
 * Localization hook.
 * Category: Hook
 *
 * Responsible for:
 * - Providing components with access to the current language.
 * - Providing translation utilities.
 * - Providing language switching functionality.
 */

import { useCallback } from 'react';
import {
  AVATAR_MAX_SIZE_MB,
  CHAT_LIMITS,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PLAYER_LIMITS,
} from '@transcendence/shared';
import { useLanguageStore } from './useLanguageStore';
import { translations, type TranslationKey } from './translations';

const SHARED_TRANSLATION_VALUES: Record<string, number> = {
  chatMax: CHAT_LIMITS.maxMessageLength,
  playerMin: PLAYER_LIMITS.minPlayersPerMatch,
  playerMax: PLAYER_LIMITS.maxPlayersPerMatch,
  emailMax: EMAIL_MAX_LENGTH,
  passwordMin: PASSWORD_MIN_LENGTH,
  passwordMax: PASSWORD_MAX_LENGTH,
  avatarMaxMb: AVATAR_MAX_SIZE_MB,
};

function interpolateSharedValues(value: string): string {
  return value.replace(
    /\{(chatMax|playerMin|playerMax|emailMax|passwordMin|passwordMax|avatarMaxMb)\}/g,
    (match, key: string) => String(SHARED_TRANSLATION_VALUES[key] ?? match)
  );
}

export function useLanguage() {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);

  const resolve = useCallback(
    (path: TranslationKey | (string & {})): unknown => {
      const keys = path.split('.');
      let current: unknown = translations[language] || translations.es;

      for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
          current = (current as Record<string, unknown>)[key];
        } else {
          return undefined;
        }
      }

      return current;
    },
    [language]
  );

  // Accepts valid TranslationKeys or custom string fallbacks
  const t = useCallback(
    (path: TranslationKey | (string & {})): string => {
      const value = resolve(path);

      return typeof value === 'string' ? interpolateSharedValues(value) : ''; // Triggers the || fallback in the UI
    },
    [resolve]
  );

  // Returns a translated list of strings (e.g. module requirements).
  const tList = useCallback(
    (path: TranslationKey | (string & {})): string[] => {
      const value = resolve(path);

      return Array.isArray(value)
        ? value
            .filter((entry): entry is string => typeof entry === 'string')
            .map(interpolateSharedValues)
        : [];
    },
    [resolve]
  );

  return {
    language,
    setLanguage,
    t,
    tList,
  };
}
