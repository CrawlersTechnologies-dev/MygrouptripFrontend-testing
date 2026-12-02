import * as React from 'react';
import { cn } from '@/lib/utils';

/** Shared MGT error feedback; pair its id with the control's aria-describedby. */
export function FieldError({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  if (children == null || children === '') return null;
  return <p {...props} role="alert" className={cn('caption mgt-field-error', className)}>
    <span className="mgt-field-error-icon" aria-hidden="true" />
    <span>{children}</span>
  </p>;
}
