// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LeaveMatchDialog } from './LeaveMatchDialog';
import { useMatchGuardStore } from '../store/useMatchGuardStore';

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

const abandon = vi.fn();
const proceed = vi.fn();

function renderDialog() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(<LeaveMatchDialog />);
  });

  return document.body.querySelector('[role="alertdialog"]');
}

function buttonNamed(
  dialog: Element | null,
  label: string
): HTMLButtonElement | null {
  if (!dialog) {
    return null;
  }

  const buttons = dialog.querySelectorAll<HTMLButtonElement>('button');

  for (const button of buttons) {
    if (button.textContent === label) {
      return button;
    }
  }

  return null;
}

beforeEach(() => {
  vi.clearAllMocks();
  useMatchGuardStore.getState().disarm();
  useMatchGuardStore.getState().arm(abandon);
  useMatchGuardStore.getState().request({ proceed });
});

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }

  useMatchGuardStore.getState().disarm();
  vi.clearAllMocks();
});

describe('LeaveMatchDialog', () => {
  it('asks one question with a yes and a no answer', () => {
    const dialog = renderDialog();

    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('¿Abandonar partida?');
    expect(dialog?.querySelectorAll('button')).toHaveLength(2);
    expect(buttonNamed(dialog, 'Sí')).not.toBeNull();
    expect(buttonNamed(dialog, 'No')).not.toBeNull();
  });

  it('keeps the match when the player answers no', () => {
    const no = buttonNamed(renderDialog(), 'No');

    expect(no).not.toBeNull();

    act(() => no?.click());

    expect(abandon).not.toHaveBeenCalled();
    expect(proceed).not.toHaveBeenCalled();
    expect(useMatchGuardStore.getState().open).toBe(false);
  });

  it('abandons the match and continues when the player answers yes', () => {
    const yes = buttonNamed(renderDialog(), 'Sí');

    expect(yes).not.toBeNull();

    act(() => yes?.click());

    expect(abandon).toHaveBeenCalledTimes(1);
    expect(proceed).toHaveBeenCalledTimes(1);
    expect(useMatchGuardStore.getState().open).toBe(false);
  });

  it('renders nothing while the guard is not asking', () => {
    useMatchGuardStore.getState().cancel();

    expect(renderDialog()).toBeNull();
  });
});
