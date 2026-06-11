# Google OAuth Authentication Implementation

## Task
Implement "Continue with Google" authentication in the MarketZone Next.js project, integrating with the existing custom token-based auth system.

## Files Created

1. **`src/app/api/auth/google/route.ts`** - Google OAuth backend API route
   - Accepts POST with `{ idToken }` from Google Identity Services
   - Verifies the Google ID token using `google-auth-library`'s `OAuth2Client`
   - Extracts user info (email, name, picture) from verified token
   - Finds or creates user in database (password: null for OAuth users)
   - Links Google account via the existing `Account` model (provider: 'google')
   - Creates a session using the same pattern as login/register routes
   - Returns `{ success: true, data: { user, token } }` format
   - Returns 503 if `GOOGLE_CLIENT_ID` env var is not set
   - Returns 401 for invalid Google tokens

2. **`src/app/api/auth/google/config/route.ts`** - Google config API route
   - GET endpoint returning `{ clientId, configured }` 
   - Returns `null` clientId and `configured: false` when not set
   - Used by frontend to determine if Google Sign-In is available

3. **`src/types/google-identity.d.ts`** - TypeScript declarations for Google Identity Services
   - Declares `IdConfiguration`, `CredentialResponse`, `GsiButtonConfiguration`, `PromptMomentNotification`
   - Augments the `Window` interface with `google?.accounts` API

## Files Modified

4. **`src/components/pages/AuthPage.tsx`** - Updated Google Sign-In button
   - Added `useEffect`, `useCallback`, `useRef` imports
   - Added Google state: `googleLoading`, `googleClientId`, `googleConfigured`, `googleScriptLoaded`, `googleCallbackRef`
   - Added `handleGoogleCallback` - sends ID token to backend, handles auth flow
   - Added `useEffect` to load Google Identity Services script dynamically
   - Added `useEffect` to fetch Google Client ID from config API
   - Added `handleGoogleSignIn` - initializes Google Sign-In and prompts One Tap
   - Updated button: shows loading spinner, calls `handleGoogleSignIn`, shows toast if not configured

5. **`src/lib/i18n.ts`** - Added i18n translation keys
   - French: `auth.googleNotConfigured`, `auth.googleNotConfiguredDesc`, `auth.googleSignInFailed`, `auth.googleSignInFailedDesc`, `auth.googleNotAvailable`, `auth.googleLoading`
   - English: Same keys with English translations

## Package Installed

- `google-auth-library@10.7.0` - For backend Google ID token verification

## How It Works

1. On page load, the AuthPage fetches `/api/auth/google/config` to check if Google Sign-In is configured
2. The Google Identity Services script (`accounts.google.com/gsi/client`) is loaded dynamically
3. When user clicks "Continue with Google":
   - If not configured → shows info toast explaining Google Sign-In isn't available
   - If configured → initializes Google Sign-In with the client ID and prompts One Tap
4. After user authenticates with Google, the credential (ID token) is sent to `/api/auth/google`
5. Backend verifies the token, finds/creates the user, creates a session
6. Frontend stores the auth token and navigates to the appropriate dashboard

## Configuration

To enable Google Sign-In, add to `.env`:
```
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

Without this variable, the Google Sign-In button will gracefully show a toast message saying it's not configured.
