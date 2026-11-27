# WaveLive — Operations & Production Runbook

## 1. System Components & Port Allocations

| Service | Container Name | Internal Port | Host Port | Protocol | Description |
|---|---|---|---|---|---|
| Frontend Web | `wavelive-web` | 3000 | 3000 | HTTP | Next.js App Router |
| Backend API | `wavelive-api` | 4000 | 4000 | HTTP/WS | NestJS + Socket.IO |
| PostgreSQL | `wavelive-postgres` | 5432 | 5432 | TCP | Primary Relational DB |
| Redis | `wavelive-redis` | 6379 | 6379 | TCP | Caching & Presence |
| MediaMTX RTMP | `wavelive-mediamtx` | 1935 | 1935 | TCP | Broadcaster Ingest |
| MediaMTX HLS | `wavelive-mediamtx` | 8888 | 8888 | HTTP | Listener Audio Playback |
| MediaMTX API | `wavelive-mediamtx` | 9997 | 9997 | HTTP | Server Health & Paths |

## 2. Startup & Deployment

### Quick Local Start
```bash
docker compose up --build -d
```

### Database Initialization & Migration
```bash
# Push schema and apply seed
pnpm --filter @wave-live/api prisma db push
pnpm --filter @wave-live/api prisma db seed
```

### Verification
```bash
curl http://localhost:4000/api/health/ready
```
Expected output:
```json
{
  "status": "ok",
  "services": {
    "database": "ok",
    "redis": "ok",
    "mediamtx": "ok"
  }
}
```

## 3. Operational Monitoring & Metrics

### Prometheus Metrics
Prometheus endpoint: `http://localhost:4000/api/metrics`
Key operational metrics exposed:
- `http_requests_total`: Counter of API requests by status and route.
- `http_request_duration_seconds`: Histogram of API latency.
- `process_cpu_user_seconds_total`: Node.js CPU utilization.
- `nodejs_heap_size_used_bytes`: Memory consumption.

### Media Server Path Inspection
Inspect active live streams directly:
```bash
curl http://localhost:9997/v3/paths/list
```

## 4. Backup & Disaster Recovery

### PostgreSQL Database Backup
```bash
docker exec -t wavelive-postgres pg_dump -U wavelive wavelive > backup_$(date +%Y%m%d_%H%M%S).sql
```

### PostgreSQL Restore
```bash
cat backup.sql | docker exec -i wavelive-postgres psql -U wavelive -d wavelive
```

## 5. Scaling Strategy

1. **API & Web**: Stateless containers horizontally scalable behind an ALB.
2. **Socket.IO**: Uses Redis adapter for multi-instance socket broadcasting.
3. **MediaMTX & HLS Delivery**:
   - MediaMTX handles RTMP audio transcoding.
   - CloudFront CDN edge caches all 1-second HLS `.ts` segments.
   - Origin egress remains nearly constant regardless of audience size.
