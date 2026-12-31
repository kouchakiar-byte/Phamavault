# Mobile API (Phase 1)

The Expo app in `mobile/` uses the same accounts, sessions and subscriptions as pharmavault.ir.
The website keeps its `pv_session` cookie. The app receives the same session token in JSON and
sends it as `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/mobile/login` | none | Sign in with email or mobile + password. Returns `{ token, user }`. |
| POST | `/api/mobile/register-code` | none | Sends the same email verification code as the website. |
| POST | `/api/mobile/register` | none | Creates the account with the website fields and returns a token. |
| POST | `/api/mobile/forgot` | none | Email-only password reset. The public reply is always neutral. The email link opens the website reset page. |
| GET | `/api/mobile/me` | Bearer | Profile and subscription status. |
| POST | `/api/mobile/logout` | Bearer | Deletes this session. |
| POST | `/api/ai/chat` | Bearer or cookie | Existing PharmaVault AI chat. Quotas and Guard are unchanged. |
| POST | `/api/ai/transcribe` | Bearer or cookie | Existing voice transcription. |

## Security notes

- The token is 32 random bytes (`base64url`), stored only as SHA-256, same as the website cookie.
- Creating a mobile session deletes the account's other sessions. A licence stays one user, one device.
- Login is rate-limited per IP. Password checks reuse the website lock (5 failures, 15 minutes).
- Tokens, passwords and reset links are not logged.
- Cookie requests still require a matching `Origin`. A Bearer request may come from the Expo preview
  origin because a browser does not attach `Authorization` automatically (CSRF does not apply).
- CORS is limited to `localhost`, `127.0.0.1` and `pharmavault.ir`. Native apps do not use CORS.
- `getUser()` reads the cookie first, then a well-formed Bearer token. Existing website routes keep working.

## Website login vs app login

The website sign-in form still asks for the mobile number. The app accepts email or mobile so the
same account can be opened from either identifier. Password reset remains email-only.
