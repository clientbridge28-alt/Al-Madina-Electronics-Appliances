# Security Summary

**Reviewed Files**: 14 (`src/context/AuthContext.tsx`, `src/components/auth/LoginModal.tsx`, `src/services/firebase.ts`, `src/services/presence.ts`, `src/types/rbac.ts`, `src/types/erp.ts`, `src/components/admin/SuperAdminView.tsx`, `src/components/layout/Header.tsx`, `src/components/audit/AuditBackupView.tsx`, `src/components/common/AiAssistantModal.tsx`, `server.ts`, `firestore.rules`, `database.rules.json`, `firebase-blueprint.json`)
**Issues Resolved**: 5

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Automatic Login / Persistent Browser Token | `src/context/AuthContext.tsx` | 976 | Firebase Auth persisted sessions in browser IndexedDB/localStorage across reloads, allowing immediate entry into the ERP without presenting the login screen. | High | Fixed | Switched Firebase Auth exclusively to `inMemoryPersistence` on startup and across all Google/Email/Sign-Up handlers, clearing in-memory ERP state and presence on reload/logout. |
| Stale Secondary Owner Privilege | `src/types/rbac.ts`, `firestore.rules`, `server.ts` | 179 / 35 / 45 | A legacy email address was still authorized alongside `wrelectronicsofficial@gmail.com` inside Owner allowlists, Firestore `isBootstrappedOwner()`, and backend privilege checks. | Critical | Fixed | Removed the legacy email across frontend RBAC, Firestore security rules, and Express Admin SDK endpoints so `wrelectronicsofficial@gmail.com` is the sole canonical Owner. |
| Self-Registration Role Escalation Risk | `firestore.rules` | 768 | Supporting open account registration requires permitting a new authenticated user to create their initial `users/{uid}` document without allowing privilege, permission, or activation flags to be forged. | High | Fixed | Constrained unverified/new `users/{uid}` creation strictly to `role == 'Custom'`, `active == false`, `suspended == false`, `permissions.size() == 0`, `sessionVersion == 1`, `mfaEnabled == false`, and token-matched email. |
| OTP Request Flooding & Re-Use | `server.ts` | 818 | Rapid repeated requests to `/api/mfa/request` could spam a user's inbox with verification codes without an enforceable server-side resend delay. | Medium | Fixed | Added per-challenge `lastSentAt` tracking enforcing a strict 60-second cooldown returning HTTP `429` (`retryAfterSeconds`), alongside single-use SHA-256 hashed 6-digit codes, 5-minute TTL, and 5-attempt lockout. |
| Client-Only Staff Status Changes Without Token Revocation | `server.ts` | 1328 | Suspending or changing a user's role solely on the client did not revoke existing Firebase refresh tokens or synchronize custom claims on the Identity Provider. | High | Fixed | Added Owner-protected `POST /api/admin/bootstrap-owner` and `PATCH /api/admin/users/:uid` endpoints using Firebase Admin SDK to enforce `sessionVersion` increments, sync custom claims, and call `revokeRefreshTokens`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts`, `.env.example` | SMTP credentials, `GEMINI_API_KEY`, `OWNER_BOOTSTRAP_SECRET`, and WordPress backup tokens remain strictly server-side in `process.env` and are excluded from client bundles. |
| Immutable Audit Trails | `firestore.rules` | `auditLogs`, `adminLoginAudits`, and `securityEvents` enforce `allow update, delete: if false;`, guaranteeing tamper-evident login, logout, 2FA, and ERP audit records. |
| Real-Time Presence Isolation | `database.rules.json` | Realtime Database rules restrict `/presence/{uid}` writes strictly to verified matching `auth.uid`, while allowing reads only by the user themselves or verified `wrelectronicsofficial@gmail.com` / `isOwner` claim. |
| Mandatory Admin 2FA Gate | `src/components/admin/SuperAdminView.tsx` | Entering SuperAdminView as `wrelectronicsofficial@gmail.com` mandates second-factor verification (live 6-digit Email OTP when SMTP is active, or fresh credential/Google re-authentication when running static-only) and logs IP and timestamp to `adminLoginAudits`. |
| Production Bundle Isolation | `vite.config.ts`, `.github/workflows/deploy.yml` | Build plugin strips local sandbox `firebase-applet-config.json` during CI/GitHub Pages builds and verifies zero leakage of sandbox project identifiers in `dist/`. |
| Dependencies (`npm audit`) | `package-lock.json` | Transitive advisories exist inside the upstream `firebase` SDK dependency chain (`@grpc/grpc-js`), requiring a breaking major Firebase upgrade outside this task scope; no custom secrets or runtime exploits are exposed. |

---

## PoC Verification

### 1. Eliminating Automatic Login Across Browser Reloads
#### Summary
| Field | Value |
|---|---|
| Issue Type | Persistent Browser Auth Session Bypassing Login Screen |
| Impact | High |
| Affected File | `src/context/AuthContext.tsx:976` |
| Test Scenario | User reloads or opens a fresh browser tab after authenticating with Google or Email/Password. |

#### How It Was Fixed
Enforced `inMemoryPersistence` during Auth initialization and before every `signInWithPopup`, `signInWithEmailAndPassword`, and `createUserWithEmailAndPassword` call, and asserted zero `browserLocalPersistence` references in source tests.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Browser opens or reloads the application | `AuthProvider` mounts with `status = 'loading'` |
| 2 | Startup effect runs `setPersistence(auth, inMemoryPersistence)` at `src/context/AuthContext.tsx:977` | No auth token exists in IndexedDB or localStorage |
| 3 | `onAuthStateChanged` fires with `null` user | Sets `status = 'unauthenticated'` and renders `LoginModal` immediately |

#### Conclusion
**Fix Verified** - Reloading or opening the app always lands cleanly on the Login screen without automatic entry.

---

### 2. Blocking Former Secondary Owner Account From Admin Access
#### Summary
| Field | Value |
|---|---|
| Issue Type | Residual Unauthorized Admin Email Allowlist |
| Impact | Critical |
| Affected File | `src/types/rbac.ts:179`, `firestore.rules:35`, `server.ts:45` |
| Test Scenario | Verified user authenticated as `clientbridge28@gmail.com` attempts to bootstrap an Owner profile, call `/api/admin/bootstrap-owner`, or write to `/admins/{uid}`. |

#### How It Was Fixed
Replaced all Owner email arrays with the single canonical address `wrelectronicsofficial@gmail.com` across RBAC helpers, Firestore rules, and backend Express route middleware.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Sign-in resolves `isOwnerEmail('clientbridge28@gmail.com')` at `src/types/rbac.ts:183` | Returns `false`; `resolveAuthenticatedProfile` denies automatic Owner bootstrap (`allowed: false`) |
| 2 | Direct Firestore write to `/admins/{uid}` hits `isBootstrappedOwner()` at `firestore.rules:35` | `request.auth.token.email.lower() == 'wrelectronicsofficial@gmail.com'` evaluates to `false` -> `PERMISSION_DENIED` |
| 3 | Direct HTTP request to `/api/admin/bootstrap-owner` reaches `server.ts:1132` | Returns HTTP `403 Forbidden` |

#### Conclusion
**Fix Verified** - Only `wrelectronicsofficial@gmail.com` holds Owner bootstrap, SuperAdmin, and backend admin claim authority.

---

### 3. Self-Registration Privilege Escalation Blocked by Firestore Rules
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unprivileged User Attempting to Self-Assign Active Staff or Owner Role |
| Impact | High |
| Affected File | `firestore.rules:768` |
| Test Scenario | Newly registered user crafts a direct Firestore `setDoc` to `/users/{uid}` setting `role: 'Owner'`, `active: true`, or non-empty `permissions`. |

#### How It Was Fixed
Added strict field-level invariant checks on `/users/{userId}` `allow create` requiring self-registrations to write strictly `role == 'Custom'`, `active == false`, `suspended == false`, `permissions.size() == 0`, `sessionVersion == 1`, and `mfaEnabled == false`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Forged payload arrives at `match /users/{userId}` create rule (`firestore.rules:768`) | Fails `isBootstrappedOwner()` and `hasMatchingStaffInvite()` |
| 2 | Falls through to self-registration branch (`firestore.rules:776-785`) | Checks `incoming().active == false && incoming().role == 'Custom' && incoming().permissions.size() == 0` |
| 3 | Any mismatch in role, permissions, or activation state | Rejected at database layer with `PERMISSION_DENIED` |

#### Conclusion
**Fix Verified** - Newly registered users can only create an inactive, zero-permission pending profile awaiting Owner activation.

---

### 4. Enforcing 60-Second Cooldown and Brute-Force Lockout on Email OTP MFA
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Rate Limit / Flood Control on MFA Challenge Creation |
| Impact | Medium |
| Affected File | `server.ts:818` |
| Test Scenario | Authenticated client issues a second `POST /api/mfa/request` call 10 seconds after receiving an active OTP challenge. |

#### How It Was Fixed
Stored `lastSentAt` on active OTP challenge records and rejected re-issuance inside 60 seconds with HTTP `429` and remaining `retryAfterSeconds`, alongside SHA-256 verification and 5-attempt lockout.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request passes Firebase ID token verification in `/api/mfa/request` (`server.ts:803`) | Loads existing challenge from `otpStore` |
| 2 | Checks `existing && !existing.used && existing.lastSentAt && now - existing.lastSentAt < 60_000` (`server.ts:818`) | Calculates remaining `retryAfterSeconds` |
| 3 | Returns HTTP `429` JSON error before generating a new OTP or touching SMTP | **Rate-Limited Safely** |

#### Conclusion
**Fix Verified** - OTP email dispatch is strictly throttled to once per 60 seconds per account and locks out after 5 invalid guesses.
