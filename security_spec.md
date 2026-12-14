# Security Specification & Hardened Rules Plan — Comprensia

## 1. Data Invariants
1. **Default Deny**: Any unmatched path or operation inside Firestore MUST resolve to `false`.
2. **Project Ownership (`projects/{projectId}`)**: A project cannot be created with `ownerId != request.auth.uid`, requires verified email (`email_verified == true`), and `ownerId` + `createdAt` remain immutable on update.
3. **Subcollection Master Gate (`audits`, `findings`, `userTests`)**: Every subcollection read/write under `/projects/{projectId}` validates via `get()` that the parent `/projects/{projectId}` document exists and its `.ownerId == request.auth.uid`.
4. **Human Validation Ethics Gate (`userTests`)**: A user test cannot be saved unless `consentRecorded == true` AND `anonymised == true`.
5. **PII Isolation (`users`, `pilotSubmissions`)**:
   - `/users/{userId}` can never be listed or read by another user.
   - `/pilotSubmissions/{submissionId}` allows public creation only when `privacyConsent == true` and `status == 'submitted'`. Unauthenticated visitors cannot `get`, `list`, `update`, or `delete` submissions. Verified admin (`ignaciojldgs@gmail.com` with `email_verified == true`) can review/triage all submissions; authenticated submitters can read only their own submissions (`submitterUid == request.auth.uid`).
6. **Temporal & Volumetric Integrity**: All `createdAt`/`updatedAt` timestamps MUST equal `request.time`, IDs MUST match `^[a-zA-Z0-9_\-]+$` with length `<= 128`, and every string/list enforces strict bounds.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Project Create**: Include `{ ..., isAdmin: true }` alongside valid project fields -> Rejected by `hasOnly(...)`.
2. **Identity Spoofing on Project Create**: Set `ownerId: "victim-uid"` when signed in as attacker -> Rejected by `data.ownerId == request.auth.uid`.
3. **Unverified Email Write**: Signed in with `email_verified: false` creating `/projects/p1` -> Rejected by `isVerifiedUser()`.
4. **Oversized ID Poisoning**: Path `/projects/${'a'.repeat(500)}` -> Rejected by `isValidId(projectId)` (`size() <= 128`).
5. **Owner Hijack on Project Update**: Attempt `update` modifying `ownerId` -> Rejected by `incoming().ownerId == existing().ownerId` and `affectedKeys().hasOnly(...)`.
6. **Client Timestamp Forgery**: Send `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> Rejected by `createdAt == request.time`.
7. **Orphan Audit Injection**: Create `/projects/missing/audits/a1` when parent project doesn't exist or belongs to another user -> Rejected by parent `get(...)` Master Gate.
8. **Non-Consented User Test**: Create `userTests` entry with `consentRecorded: false` or `anonymised: false` -> Rejected by `isValidUserTest()`.
9. **Blanket Query Scraping on Pilots**: Anonymous or non-admin user runs `list` on `/pilotSubmissions` without matching `submitterUid == request.auth.uid` -> Rejected by `allow list`.
10. **Admin Escalation by Unverified Email**: Token claims `email: "ignaciojldgs@gmail.com"` with `email_verified: false` reading `/pilotSubmissions` -> Rejected by `isAdmin()`.
11. **Public Pilot Pre-Accepted Status Bypass**: Public visitor creates `/pilotSubmissions/s1` with `status: "accepted"` -> Rejected (`status == 'submitted'` enforced on create).
12. **Terminal Archive Mutation Bypass**: Non-admin attempts updating `/pilotSubmissions/s1` status -> Rejected by `isAdmin()` update gate.
