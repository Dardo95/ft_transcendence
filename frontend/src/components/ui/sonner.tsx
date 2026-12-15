/** Theme-aware Sonner toast container configured with project icons and durations. */

import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from 'lucide-react';

import { TIMING_DEFAULTS } from '@transcendence/shared';
import { UI } from '@/components/layout/layoutStyles';

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();

  return (
    <Sonner
      duration={TIMING_DEFAULTS.toastDurationMs}
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className={UI.icon.sm} />,
        info: <InfoIcon className={UI.icon.sm} />,
        warning: <TriangleAlertIcon className={UI.icon.sm} />,
        error: <OctagonXIcon className={UI.icon.sm} />,
        loading: <Loader2Icon className={`${UI.icon.sm} ${UI.icon.spinner}`} />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: `cn-toast ${UI.feedback.toastBase}`,
          actionButton: UI.feedback.toastAction,
          closeButton: UI.feedback.toastClose,
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
