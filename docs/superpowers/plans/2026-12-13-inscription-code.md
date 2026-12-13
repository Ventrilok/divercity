# Sign-up in three screens with a code — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Sign-up becomes three screens: details (with password confirmation), e-mailed code, welcome.

**Architecture:** Supabase Auth already e-mails an OTP with the confirmation template (`{{ .Token }}`) and verifies it
with `verifyOtp({ email, token, type: "email" })` (no captcha on `/verify`, checked locally). A code form replaces the
sign-up form once sent; the auth screen shows a welcome card once the code is verified and holds back its
"signed in → go back" redirect until the diver presses « Explorer la carte ».

**Tech Stack:** React 19, supabase-js, Vitest, Playwright + Mailpit.

**Spec:** `docs/superpowers/specs/2026-12-13-inscription-code-design.md`

## Global Constraints

- Interface text in `src/i18n/fr-auth.ts` only. Files ≤ 200 lines, functions ≤ 50.
- Two PRs, both targeting `main`, each < 400 changed lines.
- No migration, no RLS change, no dependency.
- Existing confirmed address: local stack answers `422 user_already_exists`; hosted answers 200 with
  `user.identities` empty. Both mean "exists".

## Review Focus

- Code field: digits pasted with spaces, or a hosted OTP length other than 6 → accept 6 to 10 digits, spaces stripped.
- Wrong or expired code → `otp_expired` → message, field kept, diver can retry or resend.
- Screen 3 must survive the session appearing (the auth screen redirects signed-in divers away).
- An account confirmed through sign-in (« pas encore confirmée ») must also be able to enter a code.
- Resend needs a fresh captcha token, like every other send.

---

## PR 1 — `feature/signup-existing-address`

### Task 1: Password confirmation and existing address

**Files:** `src/auth/SignUpFields.tsx`, `src/auth/SignUpForm.tsx`, `src/auth/useSignUp.ts`, `src/data/session.ts`,
`src/screens/AuthScreen.tsx`, `src/i18n/fr-auth.ts`, `e2e/session.ts`, `e2e/sign-up.spec.ts`,
`docs/administration.md`.

- [ ] e2e: `submitSignUp` also fills « Confirmer le mot de passe » with the same password.
- [ ] e2e `sign-up.spec.ts`: replace "answers an address that already has an account exactly like a new one" by
  "refuses an address that already has an account and offers sign-in or a new password": alert
  `fr.signUp.exists`, links `fr.signUp.signIn` → `/connexion`, `fr.auth.forgot` → `/mot-de-passe-oublie` (check
  path), no profile created for the second pseudonym.
- [ ] e2e: "refuses two different passwords before sending anything": no `/auth/v1/signup` request, message
  `fr.signUp.passwordMismatch` described by the confirmation field (`aria-invalid`).
- [ ] `session.signUp` returns `"exists"` when `error.code === "user_already_exists"` or
  `data.user?.identities?.length === 0`.
- [ ] `useSignUp`: status `"mismatch"` set before any request when `password !== passwordAgain`; `"exists"` passed
  through. `NewAccount` stays as is; the second password lives in the form state only.
- [ ] `SignUpForm` takes `forgotLink: ReactNode`; on `"exists"` shows the alert and both links.
- [ ] `docs/administration.md`: the line saying a known address gets "envoyé" now says it is refused.
- [ ] `npm run check`, `npx playwright test e2e/sign-up.spec.ts`, commit, push, PR.

## PR 2 — `feature/signup-code` (branched from PR 1, targets `main`)

### Task 2: Code verification in the data layer

**Files:** `src/data/auth-result.ts`, `src/data/auth-result.test.ts`, `src/data/session.ts`.

- [ ] Test: `authFailure({ code: "otp_expired", status: 403 })` → `"wrong-code"`.
- [ ] `AuthFailure` gains `"wrong-code"`.
- [ ] `verifyEmailCode(email: string, code: string): Promise<"verified" | AuthFailure>` with
  `verifyOtp({ email, token: code, type: "email" })`.

### Task 3: Code screen and welcome screen

**Files:** create `src/auth/CodeForm.tsx`, `src/auth/useEmailCode.ts`, `src/auth/Welcome.tsx`; modify
`SignUpForm.tsx`, `SignInForm.tsx`, `useSignIn.ts`, `screens/AuthScreen.tsx`, `i18n/fr-auth.ts`.

- `CodeForm({ email, onVerified, back }: { email: string; onVerified: () => void; back: ReactNode })`: title
  `fr.code.title`, text `fr.code.sent(email)`, field `inputMode="numeric"`, `autoComplete="one-time-code"`,
  spaces stripped, 6–10 digits, « Valider », « Renvoyer le code » (Turnstile token, `resendConfirmation`), `back`.
- Sign-up: once `"sent"`, `SignUpForm` renders `CodeForm` with back = « Changer d'adresse » (status back to idle,
  fields kept).
- Sign-in: `"resent"` renders `CodeForm` with back = « Retour à la connexion ». Resend button text becomes
  « Recevoir un code »; `notConfirmed` text mentions the code.
- `AuthScreen`: `onVerified` sets `welcome = true`; the redirect effect skips while `welcome`; renders
  `Welcome({ onExplore })`: « Bienvenue sur DiverCity, {displayName} ! », « Explorer la carte » →
  `replaceScreen(returnAddress(search))`.

### Task 4: E-mail and tests

**Files:** `supabase/templates/confirmation.html`, `supabase/config.jsonc` (subject), `e2e/mailpit.ts`,
`e2e/session.ts`, `e2e/sign-up.spec.ts`, `e2e/sign-in.spec.ts`, `docs/administration.md`.

- [ ] Template: button replaced by `{{ .Token }}` in large spaced digits; preheader and footer speak of a code
  that expires in one hour. Subject « Votre code DiverCity ».
- [ ] `emailCodeFor(email): Promise<string>`: newest message, first run of 6–10 digits in its text.
- [ ] `signUp` helper: fill, type the code, press « Valider », see the welcome, press « Explorer la carte », account
  shown.
- [ ] e2e sign-up: full journey lands back on the map signed in; wrong code shows `fr.code.wrong`; « Changer
  d'adresse » returns to filled fields.
- [ ] e2e sign-in: unconfirmed account → « Recevoir un code » → code → welcome.
- [ ] `docs/administration.md`: the hosted template must be pasted when the release is published; check OTP length.
- [ ] `npm run check`, full `npm run e2e` once, commit, push, PR.
