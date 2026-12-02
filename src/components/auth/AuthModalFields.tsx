import React from 'react';
import { MgtIcon } from '@/components/ui/mgt-icon';
import { Input, type InputProps } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import styles from './AuthModal.module.css';

export function AuthField({ label, id, passwordVisible, onTogglePassword, ...props }: InputProps & {
  label: string; id: string; passwordVisible?: boolean; onTogglePassword?: () => void;
}) {
  return <div className="mgt-field">
    <label htmlFor={id} className="body-md type-emphasized mgt-field-label">{label}</label>
    <div className="mgt-input-control">
      <Input {...props} id={id} variant="mgt" typography="body-sm" adornment={onTogglePassword ? 'password' : undefined}
        type={onTogglePassword ? (passwordVisible ? 'text' : 'password') : props.type} />
      {onTogglePassword && <Button variant="ghost" size="icon" type="button" onClick={onTogglePassword} disabled={props.disabled}
        aria-label={`${passwordVisible ? 'Hide' : 'Show'} ${id.includes('confirm') ? 'confirm password' : 'password'}`}
        aria-controls={id} aria-pressed={passwordVisible} className="mgt-input-reveal">
        <MgtIcon name={passwordVisible ? 'visibility-off' : 'visibility'} size={17} />
      </Button>}
    </div>
  </div>;
}

export function AuthIdentity({ target, isPhone, onChange, disabled, changeLabel = 'Change' }: {
  target: string; isPhone: boolean; onChange: () => void; disabled: boolean; changeLabel?: string;
}) {
  return <div className={styles.identity}>
    <div className={`caption type-emphasized ${styles.target}`}>
      <MgtIcon name={isPhone ? 'phone' : 'email'} size={16} />
      <span>{target}</span>
    </div>
    <Button variant="link" size="sm" type="button" onClick={onChange} disabled={disabled} className={`caption font-medium ${styles.textButton}`}>{changeLabel}</Button>
  </div>;
}

export function AuthVerifiedValue({ label, value, isPhone, onChange, disabled }: {
  label: string; value: string; isPhone: boolean; onChange?: () => void; disabled?: boolean;
}) {
  return <div className="mgt-field">
    <span className="body-md type-emphasized mgt-field-label">{label}</span>
    <div className={styles.identity}>
      <div className={`caption type-emphasized ${styles.target}`}>
        <MgtIcon name={isPhone ? 'phone' : 'email'} size={16} />
        <span>{value}</span>
      </div>
      <span className={`caption type-emphasized ${styles.verified}`}>
        <MgtIcon name="check-circle" size={14} />Verified
      </span>
      {onChange && <Button variant="link" size="sm" type="button" onClick={onChange} disabled={disabled}
        className={`caption font-medium ${styles.textButton}`}>Change</Button>}
    </div>
  </div>;
}

export function AuthInlineCode({ id, value, onChange, onVerify, onResend, cooldown, disabled, verifying, hint }: {
  id: string; value: string; onChange: (value: string) => void; onVerify: () => void; onResend: () => void;
  cooldown: number; disabled: boolean; verifying: boolean; hint: string;
}) {
  return <div className={styles.stepTwo}>
    <div className={styles.inlineRow}>
      <div className="mgt-input-control">
        <Input id={id} variant="mgt" typography="body-sm" inputMode="numeric" autoComplete="one-time-code"
          placeholder="6-digit code" maxLength={6} value={value} disabled={disabled} aria-label="6-digit verification code"
          onChange={event => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (value.length === 6) onVerify(); } }} />
      </div>
      <Button variant="primary" size="md" type="button" onClick={onVerify} disabled={disabled || value.length !== 6}
        loading={verifying} loadingText="Verifying…">Verify</Button>
    </div>
    <div className={styles.codeMeta}>
      <span className={`caption ${styles.caption}`}>{hint}</span>
      {cooldown > 0 ? <span className={`caption ${styles.caption}`}>Resend in {cooldown}s</span> :
        <Button variant="link" size="sm" type="button" disabled={disabled} onClick={onResend}
          className={`caption font-medium ${styles.textButton}`}>Resend code</Button>}
    </div>
  </div>;
}

export function AuthOtp({ value, onChange, onPaste, disabled, cooldown, onResend, invalid, error }: {
  value: string; onChange: (value: string) => void; onPaste: React.ClipboardEventHandler<HTMLDivElement>;
  disabled: boolean; cooldown: number; onResend: () => void; invalid: boolean; error?: React.ReactNode;
}) {
  return <div className={styles.otpArea} onPaste={onPaste}>
    <div className="mgt-field-feedback mgt-otp-feedback">
      <InputOTP variant="mgt" maxLength={6} autoFocus disabled={disabled} value={value} onChange={onChange}
        aria-label="6-digit verification code" aria-invalid={invalid} aria-describedby={invalid ? 'auth-error' : undefined}
        data-testid="otp-input">
        <InputOTPGroup variant="mgt">
          {[0, 1, 2, 3, 4, 5].map(index => <InputOTPSlot key={index} index={index} variant="mgt" typography="label-lg" />)}
        </InputOTPGroup>
      </InputOTP>
      {error}
    </div>
    {cooldown > 0 ? <span className={`caption ${styles.caption}`}>Resend code in {cooldown}s</span> :
      <Button variant="link" size="sm" type="button" disabled={disabled} onClick={onResend} className={`caption font-medium ${styles.textButton} ${styles.resend}`}>
        <MgtIcon name="refresh" size={14} />Resend Code
      </Button>}
  </div>;
}
