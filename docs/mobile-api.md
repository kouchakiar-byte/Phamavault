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
| GET | `/api/mobile/v1/manifest` | none | Content version and revision. |
| GET | `/api/mobile/v1/content` | none | Nav, news, calculator definitions and pharmacy checker data. |
| GET | `/api/mobile/updates` | Expo Updates headers | Self-hosted OTA manifest. Returns 204 when no update is published. |
| POST | `/api/ai/chat` | Bearer or cookie | Existing PharmaVault AI chat. Quotas and Guard are unchanged. |
| POST | `/api/ai/transcribe` | Bearer or cookie | Existing voice transcription. |

## Security notes

- The token is 32 random bytes (`base64url`), stored only as SHA-256, same as the website cookie.
- Each account may keep one website session and one mobile session at the same time, from any IP.
- A new website login replaces only the previous website session. A new mobile login replaces only the previous mobile session.
- Sessions are not bound to IP. The stored IP is an audit field only.
- Password reset, account blocking and a password change still end the other sessions.
- Login is rate-limited per IP. Password checks reuse the website lock (5 failures, 15 minutes).
- Tokens, passwords and reset links are not logged.
- Cookie requests still require a matching `Origin`. A Bearer request may come from the Expo preview
  origin because a browser does not attach `Authorization` automatically (CSRF does not apply).
- CORS is limited to `localhost`, `127.0.0.1` and `pharmavault.ir`. Native apps do not use CORS.
- `getUser()` reads the cookie first, then a well-formed Bearer token. Existing website routes keep working.
- Content endpoints are public catalog data. They do not return account information.

## Website login vs app login

The website sign-in form still asks for the mobile number. The app accepts email or mobile so the
same account can be opened from either identifier. Password reset remains email-only.

## Keeping the app in sync

Site merges that change nav, news, calculator definitions or pharmacy data change the content revision.
The app fetches `/api/mobile/v1/manifest`, downloads `/api/mobile/v1/content` when the revision changes,
stores the bundle in AsyncStorage, and falls back to the copy packaged in the app when the network is unavailable.
Calculator formulas stay in the app binary; their labels, fields and defaults come from the bundle when present.

App UI and JavaScript changes use `expo-updates` with `runtimeVersion` policy `appVersion`.
EAS Update is the usual Expo path, but an Expo account and EAS network access are not reliable from Iran.
The practical path is the self-hosted endpoint `https://pharmavault.ir/api/mobile/updates` on the same Liara site.
Publish by exporting an update whose `runtimeVersion` matches the installed app version, then placing
`manifest.json` under `private/mobile-updates/<runtimeVersion>/<platform>/`. Until that file exists the endpoint returns 204 and the app keeps its embedded bundle.
A native change (new permission, new native module, SDK upgrade) needs a new store build and a new app version.
OTA cannot change native code.
