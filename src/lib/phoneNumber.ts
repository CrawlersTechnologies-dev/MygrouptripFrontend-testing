import parsePhoneNumber, {
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  isPossiblePhoneNumber,
  type CountryCode,
} from 'libphonenumber-js/max';

export { isValidPhoneNumber, isPossiblePhoneNumber };
export type PhoneCountry = CountryCode;
export const PHONE_COUNTRIES = new Set<string>(getCountries());
export const callingCode = (country: PhoneCountry) => `+${getCountryCallingCode(country)}`;

/** Validate national mobile input against the selected country and normalize for the API. */
export function validatedMobileNumber(value: string, country: PhoneCountry): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  if (!digits || !isPossiblePhoneNumber(digits, country)) return null;

  try {
    const phone = parsePhoneNumber(value, { defaultCountry: country, extract: false });
    if (!phone || phone.country !== country || !phone.isValid()) return null;
    const type = phone.getType();
    return type === 'MOBILE' || type === 'FIXED_LINE_OR_MOBILE' ? phone.number : null;
  } catch {
    return null;
  }
}
