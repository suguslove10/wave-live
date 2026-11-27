# WaveLive — Security Architecture & Threat Model

## 1. Authentication & Session Security

- **Dual-Token Strategy**:
  - **Access Token**: Short-lived JWT (15 minutes), signed with `JWT_SECRET`. Contains only subject ID, email, role, and username.
  - **Refresh Token**: Cryptographically random UUID stored in PostgreSQL with 7-day TTL. Revoked upon use (token rotation) and upon logout.
- **Cookie Security**:
  - Refresh tokens and access tokens are delivered via `httpOnly`, `sameSite: lax` cookies.
  - In production (`NODE_ENV=production`), `secure: true` enforces HTTPS-only transport.
- **Password Hashing**:
  - Passwords hashed using `bcrypt` with 10 salt rounds. Plaintext passwords never stored or logged.

## 2. Stream Credential Security

- **Separation of Concerns**:
  - Application user authentication (JWT) is completely decoupled from media ingest authentication.
  - Broadcasters stream via RTMP using an independent, randomly generated stream key (`live_<hex32>`).
- **Hashed Storage**:
  - Raw stream keys are shown **only once** upon generation or rotation in `/studio`.
  - Stored in the database only as bcrypt hashes (`streamKeyHash`).
  - Webhook authenticates publishers by comparing candidate key with hash.
- **Zero Listener Leakage**:
  - Stream keys and credentials are never included in public API responses or serialized into HLS playlists.
  - Listeners receive only public HLS URLs (`/live/<path>/index.m3u8`).

## 3. Real-Time & Chat Protection

- **Socket Rate Limiting**:
  - Chat messages throttled via Redis (maximum 5 messages per 10 seconds per user).
  - Rapid spam triggers temporary mute socket notification.
- **Moderation**:
  - Artists and administrators can delete messages in real-time (`chat:delete`).
  - Platform administrators can ban or disable abusive accounts via `/admin`.
- **Length & Injection Checks**:
  - Message length capped at 300 characters.
  - React escaping prevents XSS; NestJS class-validator sanitizes REST inputs.

## 4. API & Infrastructure Hardening

- **Helmet**: Disables MIME sniffing, clickjacking (`X-Frame-Options`), and exposes minimal server headers.
- **CORS**: Configured strictly to whitelist frontend origins (default `http://localhost:3000`).
- **Rate Limiting**: NestJS `ThrottlerGuard` protects REST endpoints (default 100 requests per 60 seconds).
- **Environment Isolation**: No hardcoded secrets in repository. `.env.example` provides template; `.env` is gitignored.
