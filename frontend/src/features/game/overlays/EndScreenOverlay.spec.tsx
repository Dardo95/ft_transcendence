// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLanguageStore } from '@/locales/useLanguageStore';
import { EndScreenOverlay } from './EndScreenOverlay';

describe('EndScreenOverlay', () => {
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
    { lang: 'en' as const, expected: 'You win' },
    { lang: 'es' as const, expected: '¡Ganaste!' },
    { lang: 'it' as const, expected: 'Hai vinto!' },
  ])('shows local victory title in $lang', ({ lang, expected }) => {
    useLanguageStore.getState().setLanguage(lang);

    act(() => {
      root.render(
        <EndScreenOverlay state="victory" onReturnToLobby={vi.fn()} />
      );
    });

    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      expected
    );
  });

  it.each([
    { lang: 'en' as const, winner: 'The winner is Alice', defeat: 'You lose' },
    { lang: 'es' as const, winner: 'El ganador es Alice', defeat: 'Perdiste' },
    {
      lang: 'it' as const,
      winner: 'Il vincitore è Alice',
      defeat: 'Hai perso',
    },
  ])(
    'names the winner with defeat subtitle and skull icon for players in $lang',
    ({ lang, winner, defeat }) => {
      useLanguageStore.getState().setLanguage(lang);

      act(() => {
        root.render(
          <EndScreenOverlay
            state="defeat"
            winnerName="Alice"
            onReturnToLobby={vi.fn()}
          />
        );
      });

      const status = container.querySelector('[role="status"]');
      expect(status?.textContent).toContain(defeat);
      expect(status?.textContent).toContain(winner);
      expect(status?.querySelector('.lucide-skull')).not.toBeNull();
    }
  );

  it('uses the neutral spectator subtitle and crown icon when subtitle is passed', () => {
    useLanguageStore.getState().setLanguage('es');

    act(() => {
      root.render(
        <EndScreenOverlay
          state="defeat"
          winnerName="Alice"
          subtitle="Resultado de la partida"
          onReturnToLobby={vi.fn()}
        />
      );
    });

    const status = container.querySelector('[role="status"]');
    expect(status?.textContent).toContain('Resultado de la partida');
    expect(status?.textContent).toContain('El ganador es Alice');
    expect(status?.textContent).not.toContain('Perdiste');
    expect(status?.querySelector('.lucide-crown')).not.toBeNull();
  });

  it.each([
    { lang: 'en' as const, expected: 'Draw' },
    { lang: 'es' as const, expected: 'Empate' },
    { lang: 'it' as const, expected: 'Pareggio' },
  ])('shows unified draw title in $lang', ({ lang, expected }) => {
    useLanguageStore.getState().setLanguage(lang);

    act(() => {
      root.render(<EndScreenOverlay state="draw" onReturnToLobby={vi.fn()} />);
    });

    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      expected
    );
  });
});
