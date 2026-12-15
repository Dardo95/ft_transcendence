// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useLanguageStore } from '@/locales/useLanguageStore';
import { ReconnectingOverlay } from './ReconnectingOverlay';

describe('ReconnectingOverlay', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it.each([
    {
      lang: 'en' as const,
      title: 'Reconnecting...',
      subtitle: 'Connection lost. Trying to resume the match...',
    },
    {
      lang: 'es' as const,
      title: 'Reconectando...',
      subtitle: 'Se perdió la conexión. Intentando retomar la partida...',
    },
    {
      lang: 'it' as const,
      title: 'Riconnessione in corso...',
      subtitle: 'Connessione persa. Tentativo di riprendere la partita...',
    },
  ])(
    'renders localized reconnecting status in $lang',
    ({ lang, title, subtitle }) => {
      useLanguageStore.getState().setLanguage(lang);

      act(() => {
        root.render(<ReconnectingOverlay />);
      });

      const status = container.querySelector('[role="status"]');
      expect(status).not.toBeNull();
      expect(status?.getAttribute('aria-live')).toBe('assertive');
      expect(status?.textContent).toContain(title);
      expect(status?.textContent).toContain(subtitle);
    }
  );
});
