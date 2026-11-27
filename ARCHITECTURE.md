# WaveLive — Architecture

## System Overview

WaveLive is a live audio broadcasting platform with a modular monolith backend, a Next.js frontend, and a MediaMTX media server for real audio streaming.

```mermaid
graph TB
    subgraph "Clients"
        OBS["OBS Studio / FFmpeg"]
        Browser["Web Browser"]
    end

    subgraph "Frontend"
        NextJS["Next.js App<br/>(Port 3000)"]
    end

    subgraph "Backend"
        NestJS["NestJS API<br/>(Port 4000)"]
        SocketIO["Socket.IO<br/>(Port 4000)"]
    end

    subgraph "Media"
        MediaMTX["MediaMTX<br/>RTMP: 1935<br/>HLS: 8888<br/>API: 9997"]
    end

    subgraph "Data"
        PostgreSQL["PostgreSQL<br/>(Port 5432)"]
        Redis["Redis<br/>(Port 6379)"]
    end

    OBS -->|"RTMP publish"| MediaMTX
    Browser --> NextJS
    NextJS -->|"REST API"| NestJS
    Browser -->|"WebSocket"| SocketIO
    Browser -->|"HLS playback"| MediaMTX
    NestJS --> PostgreSQL
    NestJS --> Redis
    SocketIO --> Redis
    NestJS -->|"Auth webhook<br/>Health check"| MediaMTX
```

## Architecture Decisions

### Modular Monolith Backend
The NestJS backend is organized into domain modules (Auth, Users, Artists, Broadcasts, Chat, etc.) within a single deployable unit. This provides clean separation of concerns while keeping deployment simple.

### Media Server Separation
MediaMTX runs as a separate infrastructure service, not embedded in the application. This allows independent scaling and matches production patterns where media processing has different resource requirements.

### Real-Time Stack
- **Socket.IO** for chat, presence, and broadcast status notifications
- **Redis** as Socket.IO adapter for multi-instance support, plus presence tracking and rate limiting
- **MediaMTX** handles the actual audio streaming (RTMP ingest → HLS output)

### Authentication Flow
```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant DB as PostgreSQL

    C->>A: POST /auth/register
    A->>DB: Create user
    A-->>C: Access + Refresh tokens

    C->>A: POST /auth/login
    A->>DB: Verify credentials
    A-->>C: Access + Refresh tokens (HTTP-only cookie)

    C->>A: GET /api/* (Bearer token)
    A->>A: Validate JWT
    A-->>C: Protected resource

    C->>A: POST /auth/refresh
    A->>DB: Validate & rotate refresh token
    A-->>C: New token pair
```

### Streaming Pipeline
```mermaid
graph LR
    subgraph "Publish"
        OBS["OBS / FFmpeg"]
        RTMP["RTMP Ingest<br/>:1935"]
    end

    subgraph "MediaMTX"
        Demux["Demux & Transcode"]
        HLSGen["HLS Segment Generator"]
    end

    subgraph "Playback"
        HLS["HLS Server<br/>:8888"]
        Player["hls.js Player"]
    end

    subgraph "Backend"
        Webhook["Auth Webhook"]
        Lifecycle["Broadcast Lifecycle"]
    end

    OBS -->|"RTMP stream"| RTMP
    RTMP --> Demux
    RTMP -->|"Publish event"| Webhook
    Webhook -->|"Validate credentials"| Lifecycle
    Demux --> HLSGen
    HLSGen --> HLS
    HLS -->|".m3u8 + .ts segments"| Player
    Lifecycle -->|"Update status"| Lifecycle
```

### Broadcast Lifecycle
```mermaid
stateDiagram-v2
    [*] --> CREATED: Artist creates broadcast
    CREATED --> READY: Artist configures settings
    READY --> LIVE: Stream detected via MediaMTX
    LIVE --> ENDED: Artist stops / stream disconnects
    ENDED --> [*]
```

### Database Schema (Core)
```mermaid
erDiagram
    User ||--o| ArtistProfile : has
    User ||--o{ RefreshToken : has
    User ||--o{ ChatMessage : sends
    User ||--o{ SongRequest : submits
    User ||--o{ Follow : follows
    User ||--o{ ListenerSession : joins
    
    ArtistProfile ||--o{ Broadcast : creates
    ArtistProfile ||--o| StreamCredential : has
    ArtistProfile ||--o{ Follow : "followed by"
    
    Broadcast ||--o{ ChatMessage : contains
    Broadcast ||--o{ SongRequest : receives
    Broadcast ||--o{ ListenerSession : "listened by"
    Broadcast ||--o| BroadcastAnalytics : tracks
    
    ChatMessage ||--o{ ModerationReport : "reported in"
```

## Module Structure (Backend)

```
apps/api/src/
├── main.ts
├── app.module.ts
├── common/              # Shared decorators, guards, filters, interceptors
│   ├── guards/          # JWT, Roles guards
│   ├── decorators/      # @CurrentUser, @Roles, @Public
│   ├── filters/         # Exception filters
│   ├── interceptors/    # Logging, transform interceptors
│   └── dto/             # Shared DTOs
├── modules/
│   ├── auth/            # Register, login, refresh, JWT strategy
│   ├── users/           # User CRUD, profile
│   ├── artists/         # Artist profiles, slug management
│   ├── broadcasts/      # Broadcast CRUD, lifecycle
│   ├── streaming/       # MediaMTX integration, stream credentials
│   ├── chat/            # Socket.IO chat gateway
│   ├── song-requests/   # Song request CRUD
│   ├── follows/         # Follow/unfollow
│   ├── presence/        # Listener presence tracking
│   ├── admin/           # Admin dashboard, moderation
│   ├── health/          # Health endpoints
│   └── metrics/         # Prometheus metrics
└── prisma/              # Prisma service
```

## Port Map

| Service    | Port | Protocol |
|-----------|------|----------|
| Frontend  | 3000 | HTTP     |
| Backend   | 4000 | HTTP/WS  |
| PostgreSQL| 5432 | TCP      |
| Redis     | 6379 | TCP      |
| MediaMTX RTMP | 1935 | RTMP |
| MediaMTX HLS  | 8888 | HTTP |
| MediaMTX API  | 9997 | HTTP |

## Technology Stack

| Layer       | Technology           |
|------------|---------------------|
| Frontend   | Next.js 14, TypeScript, Tailwind CSS, TanStack Query |
| Backend    | NestJS, TypeScript, Socket.IO, Passport JWT |
| Database   | PostgreSQL 16, Prisma ORM |
| Cache      | Redis 7 |
| Media      | MediaMTX (RTMP → HLS) |
| Container  | Docker, Docker Compose |
| CI/CD      | GitHub Actions |
| Cloud (future) | AWS (EKS, RDS, ElastiCache, CloudFront, S3) |
