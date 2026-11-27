# WaveLive — Live Music Broadcasting & Streaming Platform

WaveLive is a production-grade live audio broadcasting and discovery platform. Built with a modern dark-themed music interface, real-time Socket.IO chat, listener presence analytics, and a real MediaMTX RTMP → HLS streaming pipeline compatible with OBS Studio and FFmpeg.

---

## 🎧 Architecture Overview

```mermaid
graph TB
    subgraph Broadcaster ["Broadcasters (OBS Studio / FFmpeg)"]
        OBS["OBS Studio / Hardware Ingest"]
    end

    subgraph Media ["Media Layer (MediaMTX)"]
        RTMP[":1935 RTMP Ingest"]
        HLS[":8888 HLS Audio Server"]
    end

    subgraph Backend ["Backend API & Realtime (NestJS)"]
        API[":4000 REST API & Swagger"]
        Gateway[":4000 Socket.IO Gateway"]
        AuthHook["Streaming Webhook Authenticator"]
    end

    subgraph Data ["Data & Cache"]
        Postgres[":5432 PostgreSQL (Prisma ORM)"]
        Redis[":6379 Redis (Presence & Cache)"]
    end

    subgraph Frontend ["Frontend Web Application (Next.js 14)"]
        Web[":3000 Web Discovery & Studio"]
        Player["hls.js Persistent Audio Player"]
    end

    OBS -->|"RTMP Ingest"| RTMP
    RTMP --> HLS
    RTMP -->|"Publish Event"| AuthHook
    Web -->|"REST API"| API
    Web -->|"WebSocket (Chat & Presence)"| Gateway
    Player -->|"HLS Stream (.m3u8 + .ts)"| HLS
    API --> Postgres
    API --> Redis
    Gateway --> Redis
```

---

## 🚀 Quick Start with Docker Compose

Start the entire platform (PostgreSQL, Redis, MediaMTX, Backend API, Frontend Web) with a single command:

```bash
docker compose up --build
```

Services will be accessible at:
- **Web App**: [http://localhost:3000](http://localhost:3000)
- **API Server**: [http://localhost:4000](http://localhost:4000)
- **Swagger Documentation**: [http://localhost:4000/api/docs](http://localhost:4000/api/docs)
- **MediaMTX RTMP Ingest**: `rtmp://localhost:1935`
- **MediaMTX HLS Audio**: [http://localhost:8888](http://localhost:8888)
- **Prometheus Metrics**: [http://localhost:4000/api/metrics](http://localhost:4000/api/metrics)
- **Health Check**: [http://localhost:4000/api/health/ready](http://localhost:4000/api/health/ready)

---

## 🔑 Development Login Credentials

The development database seeds 3 sample accounts with different platform roles:

| Role | Email | Password | Access Capabilities |
|---|---|---|---|
| **ADMIN** | `admin@wavelive.dev` | `Admin123!@#` | Platform metrics, user enable/disable, broadcast moderation, reports |
| **ARTIST** | `artist@wavelive.dev` | `Artist123!@#` | Broadcast Studio (`/studio`), OBS stream keys, song request manager |
| **LISTENER** | `user@wavelive.dev` | `User123!@#` | Browse broadcasts, listen to streams, real-time chat, song requests |

> ⚠️ **Security Warning**: These accounts and passwords are for local development only. Never use these credentials in production environments.

---

## 🎙️ How to Broadcast Live Audio (OBS Studio)

1. Log in at [http://localhost:3000/login](http://localhost:3000/login) with `artist@wavelive.dev` / `Artist123!@#`.
2. Go to **Artist Studio** at [http://localhost:3000/studio](http://localhost:3000/studio).
3. Under **Create Broadcast Session**, enter a title (e.g. `Sunset Deep House Set`) and click **Initialize Broadcast**.
4. Click **Mark Ready**.
5. Copy your **RTMP Server** (`rtmp://localhost:1935`) and **Stream Key** from the studio.
6. In **OBS Studio**:
   - Go to **Settings** → **Stream**.
   - Select Service: **Custom...**
   - Server: `rtmp://localhost:1935`
   - Stream Key: `<your-stream-key>`
   - In Settings → Output → Audio: set bitrate to **128 kbps AAC**.
7. Click **Start Streaming** in OBS.
8. MediaMTX verifies your credentials, and WaveLive marks your broadcast **LIVE**!
9. Open [http://localhost:3000/live](http://localhost:3000/live) to see your stream live and listen to real audio!

### Testing via FFmpeg (No OBS Needed)

```bash
ffmpeg -re -f lavfi -i "sine=frequency=440:sample_rate=48000" \
  -c:a aac -b:a 128k -f flv \
  "rtmp://localhost:1935/dj-wavelive?key=live_key_dev_artist123"
```

---

## 📁 Repository Structure

```
wave-live/
├── apps/
│   ├── api/                   # NestJS modular monolith backend
│   │   ├── prisma/            # PostgreSQL schema & database seed script
│   │   ├── src/
│   │   │   ├── modules/       # Auth, Users, Artists, Broadcasts, Streaming,
│   │   │   │                  # Chat, SongRequests, Follows, Presence, Admin, Health
│   │   │   ├── common/        # JWT/Role guards, exception filters, interceptors
│   │   │   ├── prisma/        # Prisma service
│   │   │   └── redis/         # Redis caching & presence client
│   │   └── test/              # Unit & E2E tests
│   └── web/                   # Next.js 14 App Router frontend
│       ├── src/
│       │   ├── app/           # Pages: /, /live, /artists, /listen, /studio, /admin
│       │   ├── components/    # Audio player, Chat panel, Song requests, Cards
│       │   ├── lib/           # API fetch client, Auth context, Socket.IO
│       │   └── stores/        # Zustand audio player store
├── packages/
│   └── shared/                # Shared TypeScript types, enums, socket events
├── infrastructure/
│   ├── docker/                # Multi-stage Dockerfiles for API and Web
│   ├── mediamtx/              # MediaMTX RTMP/HLS configuration
│   └── terraform/             # AWS Cloud architecture (NLB, CloudFront, RDS, ECS)
├── docs/                      # Technical documentation
│   ├── STREAMING.md           # Deep dive into MediaMTX RTMP → HLS pipeline
│   ├── OBS_SETUP.md           # Step-by-step OBS & FFmpeg streaming guide
│   ├── OPERATIONS.md          # SRE runbook, metrics, backup, and recovery
│   ├── SECURITY.md            # Threat model, token rotation, stream key security
│   └── INCIDENT_RUNBOOK.md    # Severity levels and troubleshooting procedures
├── docker-compose.yml         # Local development orchestration
├── PROJECT_PLAN.md            # Phased project tracking
├── ARCHITECTURE.md           # System architecture & decision records
└── README.md                  # Project documentation & quick start
```

---

## 🧪 Testing & Verification

Run all test suites across the monorepo:

```bash
# Typecheck all workspaces
pnpm typecheck

# Run backend unit & integration tests
pnpm --filter @wave-live/api test
```

---

## ☁️ Cloud Architecture & Deployment Notes

When deploying WaveLive to AWS:
1. **RTMP Ingest**: Run behind an AWS **Network Load Balancer (NLB)** on port 1935 TCP (Application Load Balancers cannot handle raw RTMP).
2. **HLS Audio Distribution**: Front MediaMTX with **AWS CloudFront**. CloudFront caches 1-second `.ts` segments, absorbing 99%+ of audio bandwidth costs.
3. **Database**: AWS RDS PostgreSQL with multi-AZ read replicas.
4. **Cache & Presence**: AWS ElastiCache for Redis.
