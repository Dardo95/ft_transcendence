// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useLanguageStore } from '@/locales/useLanguageStore';
import { SideDrawer } from './SideDrawer';

function DrawerHarness() {
  const [open, setOpen] = useState(false);

  return (
    <MemoryRouter>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <SideDrawer isOpen={open} onClose={() => setOpen(false)} />
    </MemoryRouter>
  );
}

describe('SideDrawer', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    useLanguageStore.getState().setLanguage('en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('closes on Escape and restores focus to the trigger', () => {
    act(() => root.render(<DrawerHarness />));

    const trigger = container.querySelector('button')!;
    trigger.focus();
    act(() => trigger.click());

    expect(container.querySelector('[role="dialog"]')).not.toBeNull();

    act(() => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      );
    });

    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
