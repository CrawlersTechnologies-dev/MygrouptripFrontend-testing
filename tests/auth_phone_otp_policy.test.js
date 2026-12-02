import test from 'node:test';
import assert from 'node:assert/strict';
import { isTestTravelerIdentifier, requireAuthSession } from '../src/lib/authPolicy.ts';

test('password policy matches only the designated test identities', () => {
  for (const value of ['test.traveler@mygrouptrip.in', 'TEST.TRAVELER@MYGROUPTRIP.IN',
    ' test.traveler@mygrouptrip.in ']) {
    assert.equal(isTestTravelerIdentifier(value), true, value);
  }
  for (const value of ['test.travel@mygrouptrip.in', '+919182885678', '9182885678', '+91 91828 85678', '09182885678', 'test.traveler@gmail.com', 'test.travel@evil.example', '+449182885678',
    '9182885678@example.com', '+919876543210', 'regular.traveler@example.com', '', null, undefined]) {
    assert.equal(isTestTravelerIdentifier(value), false, String(value));
  }
});

test('only complete server sessions can be persisted', () => {
  const session = { token: 'access-token', user: { user_id: 'user-123', name: 'Traveler' } };
  assert.equal(requireAuthSession(session), session);
  for (const partial of [null, {}, { token: 'access-token' }, { user: session.user },
    { ...session, token: ' ' }, { ...session, user: {} },
    { ...session, is_new_user: true }, { ...session, profile_complete: false },
    { ...session, account_deactivation: { recovery_token: 'scoped-token' } }]) {
    assert.throws(() => requireAuthSession(partial), /could not be completed/);
  }
});

test('emailValidation detects dynamic domain typos and validates email formats with Zod', async () => {
  const { validateEmailAddress } = await import('../src/lib/emailValidation.ts');

  // Verify the exact case reported by the user: mahendrayarrappaofficial@agmail.com
  const userCase = validateEmailAddress('mahendrayarrappaofficial@agmail.com');
  assert.equal(userCase.valid, false);
  assert.match(userCase.error, /did you mean @gmail\.com/i);
  assert.equal(userCase.suggestion, 'mahendrayarrappaofficial@gmail.com');

  // Verify other typo domains without hardcoding
  const agmailRes = validateEmailAddress('traveler@agmail.com');
  assert.equal(agmailRes.valid, false);
  assert.match(agmailRes.error, /did you mean @gmail\.com/i);
  assert.equal(agmailRes.suggestion, 'traveler@gmail.com');

  const gamailRes = validateEmailAddress('traveler@gamail.com');
  assert.equal(gamailRes.valid, false);
  assert.match(gamailRes.error, /did you mean @gmail\.com/i);
  assert.equal(gamailRes.suggestion, 'traveler@gmail.com');

  const hotmailRes = validateEmailAddress('traveler@hotmial.com');
  assert.equal(hotmailRes.valid, false);
  assert.equal(hotmailRes.suggestion, 'traveler@hotmail.com');

  const yahooRes = validateEmailAddress('traveler@yaho.com');
  assert.equal(yahooRes.valid, false);
  assert.equal(yahooRes.suggestion, 'traveler@yahoo.com');

  const outlookRes = validateEmailAddress('traveler@outlok.com');
  assert.equal(outlookRes.valid, false);
  assert.equal(outlookRes.suggestion, 'traveler@outlook.com');

  // Verify valid emails normalized properly
  const validRes = validateEmailAddress('  Traveler@Gmail.COM  ');
  assert.equal(validRes.valid, true);
  assert.equal(validRes.normalized, 'traveler@gmail.com');

  const domainRes = validateEmailAddress('support@mygrouptrip.in');
  assert.equal(domainRes.valid, true);
  assert.equal(domainRes.normalized, 'support@mygrouptrip.in');

  // Verify invalid formats rejected by Zod
  const invalidFormats = ['', '   ', 'plainaddress', '@missinguser.com', 'user@', 'user@domain', 'user@domain.c', 'user..name@gmail.com'];
  for (const inv of invalidFormats) {
    const res = validateEmailAddress(inv);
    assert.equal(res.valid, false);
    assert.ok(res.error);
  }
});

test('phoneNumber libphonenumber-js validates, normalizes to E.164, and rejects non-mobile numbers', async () => {
  const { validatedMobileNumber, callingCode, PHONE_COUNTRIES, isValidPhoneNumber } = await import('../src/lib/phoneNumber.ts');

  // Country constants
  assert.equal(callingCode('IN'), '+91');
  assert.equal(callingCode('US'), '+1');
  assert.ok(PHONE_COUNTRIES.has('IN'));
  assert.ok(PHONE_COUNTRIES.has('US'));

  // Valid Indian mobile numbers
  const indianMobile = validatedMobileNumber('9876543210', 'IN');
  assert.equal(indianMobile, '+919876543210');

  const indianWithSpaces = validatedMobileNumber('+91 98765 43210', 'IN');
  assert.equal(indianWithSpaces, '+919876543210');

  const indianWithHyphens = validatedMobileNumber('98765-43210', 'IN');
  assert.equal(indianWithHyphens, '+919876543210');

  // Valid US mobile number
  const usMobile = validatedMobileNumber('2025550123', 'US');
  assert.equal(usMobile, '+12025550123');

  // Invalid numbers
  assert.equal(validatedMobileNumber('', 'IN'), null);
  assert.equal(validatedMobileNumber('12345', 'IN'), null); // too short
  assert.equal(validatedMobileNumber('987654321012345678', 'IN'), null); // too long
  assert.equal(validatedMobileNumber('abcdefghij', 'IN'), null); // non-digits
  assert.equal(validatedMobileNumber('08022223333', 'IN'), null); // landline/fixed line (not mobile)

  // Direct isValidPhoneNumber
  assert.equal(isValidPhoneNumber('9876543210', 'IN'), true);
  assert.equal(isValidPhoneNumber('12345', 'IN'), false);
});
