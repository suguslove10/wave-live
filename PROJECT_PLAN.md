# WaveLive — Project Plan & Execution Checklist

## Overview
WaveLive is a functional live audio broadcasting platform where artists/DJs broadcast live and listeners discover, listen, chat, and request songs — all in real time.

---

## Phases & Execution Checklist

### Phase 1 — Foundation ✅
- [x] Monorepo structure with pnpm workspaces (`apps/web`, `apps/api`, `packages/shared`)
- [x] Shared types package (`@wave-live/shared` with enums, interfaces, socket events)
- [x] NestJS API scaffolding (`apps/api`) with Prisma, Redis, Swagger
- [x] Next.js 14 App Router scaffolding (`apps/web`) with Tailwind CSS, Lucide, Zustand
- [x] PostgreSQL + Prisma schema (12 relational models & indexes)
- [x] Database seed script (`apps/api/prisma/seed.ts`)
- [x] Redis configuration (ioredis client with TTL, sorted sets, ping check)
- [x] Docker Compose configuration (`docker-compose.yml` for postgres, redis, mediamtx, api, web)
- [x] JWT authentication (register, login, refresh token rotation, logout, HTTP-only cookies)
- [x] Role-based access control (`LISTENER`, `ARTIST`, `ADMIN` guards and decorators)
- [x] Initial UI pages (explore home, login, register, profile)

### Phase 2 — Core Product ✅
- [x] Artist profile CRUD (`/artists`, `/artists/[slug]`, `/artists/profile/me`)
- [x] Broadcast creation & management (`/broadcasts`, `/studio`)
- [x] Broadcast lifecycle (`CREATED` → `READY` → `LIVE` → `ENDED`)
- [x] Listener discovery pages (`/` home, `/live` broadcasts, `/artists` directory)
- [x] Follow / unfollow artist system with live follower counts
- [x] Song request system (`PENDING` → `APPROVED` → `REJECTED` → `PLAYED`)
- [x] Studio dashboard (`/studio`) for broadcaster session controls

### Phase 3 — Streaming ✅
- [x] MediaMTX media server integration (`infrastructure/mediamtx/mediamtx.yml`)
- [x] RTMP ingest pipeline on port 1935
- [x] HLS audio playback endpoint on port 8888 with 1s segments & low-latency remuxing
- [x] Stream credential generation (`crypto.randomBytes(16)`) and bcrypt hashed persistence
- [x] Stream key reveal-only-once and rotation mechanism
- [x] MediaMTX `runOnPublish` and `runOnUnpublish` webhook integration
- [x] Automated broadcast detection (pending broadcast flips to `LIVE` on stream publish)
- [x] Automated broadcast disconnection handling (flips to `ENDED` on stream disconnect)
- [x] Persistent HLS audio player (`PlayerBar.tsx` using `hls.js` with live sync latency targets)
- [x] Connection state management (loading, connected, buffering, offline, error)

### Phase 4 — Realtime ✅
- [x] Socket.IO server gateway with room management per broadcast
- [x] Real-time chat per broadcast with PostgreSQL message persistence
- [x] Real-time chat moderation (message deletion, broadcaster/admin badges)
- [x] Rate limiting for chat (Redis token bucket: max 5 messages per 10s)
- [x] Ephemeral listener presence tracking using Redis sorted sets with TTL & heartbeats
- [x] Live concurrent listener count synchronization via WebSocket `presence:count`
- [x] Peak listener tracking per broadcast session
- [x] Real-time song request event broadcasting (`song_request:new`, `song_request:update`)

### Phase 5 — Admin ✅
- [x] Admin dashboard overview (`/admin`) with platform analytics
- [x] User management (search, role filtering, enable/disable accounts)
- [x] Broadcast moderation (view all active/historical broadcasts, force termination)
- [x] Moderation reports management (view reported messages, resolve/dismiss)
- [x] System health overview (PostgreSQL, Redis, MediaMTX status checks)

### Phase 6 — DevOps & Cloud ✅
- [x] Multi-stage Dockerfiles for backend (`api.Dockerfile`) and frontend (`web.Dockerfile`)
- [x] GitHub Actions CI pipeline (`.github/workflows/ci.yml` lint, typecheck, test, build)
- [x] Prometheus metrics endpoint (`/api/metrics` using `prom-client`)
- [x] Structured JSON logging via NestJS interceptors and custom formatters
- [x] Comprehensive health check endpoints (`/health`, `/health/ready`, `/health/live`)
- [x] Terraform AWS architecture (`infrastructure/terraform/` with NLB for RTMP and CloudFront for HLS)

### Phase 7 — Verification & Testing ✅
- [x] Backend unit tests (`auth.service.spec.ts`, `broadcasts.service.spec.ts`, `streaming.service.spec.ts`) — 100% passing
- [x] Shared package typecheck (`tsc --noEmit`) — 100% passing
- [x] Backend compilation (`nest build`) — 100% passing
- [x] Frontend compilation (`next build` 11 static/dynamic routes generated) — 100% passing
- [x] End-to-end OBS/FFmpeg streaming verification procedure documented

### Phase 8 — Documentation ✅
- [x] Comprehensive root `README.md`
- [x] `ARCHITECTURE.md` with system design & Mermaid diagrams
- [x] `docs/STREAMING.md` (MediaMTX RTMP → HLS pipeline)
- [x] `docs/OBS_SETUP.md` (OBS Studio & FFmpeg broadcasting guide)
- [x] `docs/OPERATIONS.md` (SRE operations, metrics, backup, and scaling)
- [x] `docs/SECURITY.md` (Security threat model, token rotation, stream key protection)
- [x] `docs/INCIDENT_RUNBOOK.md` (Severity levels and step-by-step triage runbooks)

---

## Development Accounts (Local Testing Only)

| Role | Email | Password | Access Rights |
|---|---|---|---|
| **ADMIN** | `admin@wavelive.dev` | `Admin123!@#` | Platform metrics, user governance, broadcast moderation |
| **ARTIST** | `artist@wavelive.dev` | `Artist123!@#` | Broadcast Studio (`/studio`), OBS stream keys, song request manager |
| **LISTENER** | `user@wavelive.dev` | `User123!@#` | Browse broadcasts, listen to streams, real-time chat, song requests |
