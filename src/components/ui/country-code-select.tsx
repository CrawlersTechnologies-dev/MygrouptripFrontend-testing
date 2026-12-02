import * as React from 'react';
import { MgtIcon } from '@/components/ui/mgt-icon';
import { cn } from '@/lib/utils';

type CountryCodeOption = { isoCode: string; code: string; name: string };

/** Native country picker with a compact, code-only selected display. */
export function CountryCodeSelect({ countries, value, valueMode = "dial-code", className, ...props }:
  Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children' | 'value'> & {
    countries: readonly CountryCodeOption[];
    value: string;
    valueMode?: "dial-code" | "country";
  }) {
  const displayCode = valueMode === "country" ? countries.find(country => country.isoCode === value)?.code : value;
  return <div className={cn('body-sm type-emphasized mgt-input-country', className)}>
    <span className="mgt-input-country-value" aria-hidden="true">{displayCode}</span>
    <MgtIcon name="chevron-down" size={12} />
    <select {...props} value={value} aria-label={props['aria-label'] ?? 'Country Code'}
      className="mgt-input-country-selector">
      {countries.map(country => <option key={country.isoCode} value={valueMode === "country" ? country.isoCode : country.code}>
        {country.code} {country.name}
      </option>)}
    </select>
  </div>;
}
