/**
 * Defense-in-depth: even though the server now rejects non-hex coverColor via
 * a strict regex schema, the client still validates before passing the value
 * to an inline `style={{ background }}`. This blocks CSS injection (e.g.
 * `url(https://evil.tld)` leaking the page visit via Referer) if a malicious
 * record ever slips through.
 */
const HEX = /^#[0-9a-fA-F]{6}$/;
const FALLBACK = '#6b7280';

export function safeColor(value: string | undefined | null): string {
  return typeof value === 'string' && HEX.test(value) ? value : FALLBACK;
}
