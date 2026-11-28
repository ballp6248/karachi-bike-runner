# Karachi Bike Runner — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/players/{playerId}` contains private player email and progression state. Only the authenticated owner (`request.auth.uid == playerId`) with a verified token (`request.auth.token.email_verified == true`) may `get`, `create`, or `update` their own document.
2. **No Enumeration / Scraping**: `allow list` and `allow delete` are strictly `false` on `/players/{playerId}`.
3. **Immutable Identity & Creation Time**: `uid` must equal `playerId` and `request.auth.uid` on create and remain unchanged on update. `createdAt` must equal `request.time` on create and remain unchanged on update. `updatedAt` must always equal `request.time`.
4. **No Shadow Fields**: Strict `keys().hasAll(...) && keys().hasOnly(...)` on create and explicit `affectedKeys().hasOnly(...)` on update prevent ghost fields (`isAdmin`, `role`, `vipHack`).
5. **Bounded Strings & Arrays**: Every string enforces `.size() <= MAX` and every array enforces `.size() <= MAX` plus element type guarding. All player progression (`coins`, `diamonds`, `rpLevel` 1..100, `rpClaimedFreeLevels`/`rpClaimedPremiumLevels` max 100, `unlockedFrames`, `equippedFrame`, `bestEndlessDistance`, `totalMissionsCompleted`, `dailyStreakDay`, `lastDailyClaimDate`, `lastFreeSpinAt`, `missionsState`, `achievementsState`, `ownedBikes`, `ownedSkins`, `ownedHelmets`, `ownedJackets`, `ownedCharacterSkins`, `equippedSkin`, `equippedHelmet`, `equippedJacket`, `equippedCharacterSkin`) is stored strictly in `/players/{playerId}` with zero browser `localStorage`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `get(/players/uid_1)` with `auth = null`.
2. **Cross-User PII Read**: `get(/players/uid_victim)` signed in as `uid_attacker`.
3. **Collection Enumeration**: `list(/players)` signed in as any authenticated user.
4. **Identity Spoofing on Create**: `create(/players/uid_a)` with `uid: "uid_b"`.
5. **Path ID Poisoning**: `create(/players/../../evil$id)` with invalid characters or >128 chars.
6. **Shadow Field Injection**: `create` or `update` adding `isAdmin: true` or `role: "admin"`.
7. **Unverified Email Spoof**: `create` or `update` with `email_verified: false`.
8. **Immutable Field Mutation**: `update` changing `uid` or `createdAt`.
9. **Client Timestamp Forgery**: `create` or `update` passing a backdated `updatedAt` != `request.time`.
10. **Negative Currency / Stat Poisoning**: `update` setting `coins: -500`, `diamonds: -10`, or `rpLevel: 999`.
11. **Array Flood / Type Poisoning**: `update` setting `ownedBikes` to 50 items or `[12345]`.
12. **Document Deletion Attempt**: `delete(/players/uid_a)` even by the owner.

## 3. Public Non-PII Real Leaderboard (`/leaderboard/{playerId}`)
1. **Zero PII Isolation**: `/leaderboard/{playerId}` stores ONLY `uid`, `name`, `flag`, `missionsCompleted`, `endlessDistance`, optional `equippedFrame` (`none|platinum|diamond|crown|conqueror`), `isPublic`, `createdAt`, `updatedAt`. No email, photoUrl, or private inventory fields are permitted (`hasOnly`).
2. **Scoped Public Read**: `allow get` and `allow list` require `resource.data.isPublic == true`, enforcing explicit `where('isPublic', '==', true)` + `limit(100)` queries on the client so all connected players can view real rankings.
3. **Verified Owner Writes Only**: `create` and `update` require `isVerifiedUser() && isValidId(playerId) && isOwner(playerId)` with strict type/range bounds (`missionsCompleted` in `0..100000`, `endlessDistance` in `0..100000000`), immutable `uid`/`createdAt`/`isPublic`, and server `request.time` timestamps. `delete` is strictly `false`.
4. **Adversarial Denials**: Cross-user score tampering (`update(/leaderboard/uid_victim)` as `uid_attacker`), unverified/unauthenticated writes, shadow fields (`email`, `isAdmin`), negative/overflow stats, and client-forged timestamps all return `PERMISSION_DENIED`.

## 4. Real-Time Add Friend System (`/riderProfiles`, `/inviteCodes`, `/friendships`, `/raceInvites`)
1. **Zero PII Exposure**: `/riderProfiles/{playerId}` stores ONLY non-PII rider card fields (`uid`, `inviteCode`, `name`, `flag`, `photoUrl`, `level`, `rankName`, `equippedFrame`, `bikeName`, `isOnline`, `lastSeenAt`, `isPublic`, `createdAt`, `updatedAt`). `allow list` is strictly `false` (no global scraping); only signed-in direct `get` is allowed.
2. **Exact-Match Invite Code Lookup**: `/inviteCodes/{code}` enforces `allow list: if false` so codes cannot be enumerated. Signed-in users may only `get` a specific normalized code. Creation is strictly bound to `incoming().uid == request.auth.uid` and `incoming().code == code`; updates and deletes are forbidden.
3. **Two-Way Mutual Friendship Integrity**: `/friendships/{friendshipId}` requires canonical ID `users[0] + '__' + users[1]` with 2 distinct valid UIDs, `request.auth.uid in users`, `addedBy == request.auth.uid`, and `exists()` verification that both UIDs have real `/riderProfiles` documents. `allow list` enforces `request.auth.uid in existing().users` (Pillar 8 Query Enforcer).
4. **Friend-Gated Race Invites & Terminal State Locking**: `/raceInvites/{inviteId}` verifies via `exists()` + `get()` on `/friendships/{friendshipId}` that sender and recipient are mutual friends. Only the recipient (`toUid`) may update `status` from `'pending'` to `'accepted'` or `'declined'`; once non-pending, all further updates return `PERMISSION_DENIED`.

## 5. Top-3 Conqueror Season Slots (`/conquerorSlots/{slotId}`)
1. **Hard 3-Slot Cap Per 30-Day Season**: Document IDs strictly enforce `^season-[0-9]{1,3}__slot-[123]$` (`slot-1`, `slot-2`, `slot-3` only). Attempting to create `slot-4` or arbitrary IDs returns `PERMISSION_DENIED`.
2. **Immutability & Anti-Hijacking**: `allow update: if false;` and `allow delete: if false;` guarantee once a player atomically claims Slot 1, 2, or 3, no one can overwrite, steal, or delete their permanent season victory.
3. **Score & Identity Integrity**: Creation requires `isVerifiedUser()`, `incoming().uid == request.auth.uid`, `incoming().score >= 150000`, `incoming().slotNumber in [1, 2, 3]` matching the path suffix, `incoming().isPublic == true`, and `incoming().claimedAt == request.time`.
4. **Zero PII & Scoped Public Read**: Only public non-PII winner fields (`slotId`, `seasonNumber`, `seasonLabel`, `slotNumber`, `uid`, `name`, `flag`, `score`, `isPublic`, `claimedAt`) are stored; `allow list` enforces `existing().isPublic == true`.
