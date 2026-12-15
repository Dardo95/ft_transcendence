/** Password input with a leading lock icon and a non-submitting visibility toggle. */
import { useState } from 'react';
import { EyeIcon, EyeOffIcon, LockIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '../../../locales/useLanguage';

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  secondary?: boolean;
}

export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  placeholder,
  disabled,
  invalid,
  describedBy,
  secondary = false,
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="relative">
      <LockIcon className={UI.form.inputIcon} aria-hidden="true" />
      <Input
        id={id}
        className={`${UI.form.inputWithIcons} ${secondary ? UI.ui.inputSecondary : ''}`}
        type={isVisible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        required
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => setIsVisible((prev) => !prev)}
        aria-label={
          isVisible
            ? t('auth.login.hidePassword') || 'Hide password'
            : t('auth.login.showPassword') || 'Show password'
        }
        className={`${UI.btn.ghost} absolute top-1/2 right-2 -translate-y-1/2`}
      >
        {isVisible ? (
          <EyeOffIcon className={UI.icon.sm} aria-hidden="true" />
        ) : (
          <EyeIcon className={UI.icon.sm} aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}
