# WaveLive — Incident Response & Triage Runbook

## Severity Levels

- **SEV-1 (Critical)**: Platform completely down, audio streaming failure affecting all broadcasters/listeners, or data breach.
- **SEV-2 (High)**: Media server ingest failing, chat gateway degraded, or partial stream failures.
- **SEV-3 (Medium)**: Single artist broadcast failure, slow API response times, or non-critical UI glitches.

---

## 1. Incident: Broadcaster Cannot Ingest Audio (OBS "Failed to Connect")

### Symptoms
- OBS Studio displays "Failed to connect to server" or reconnect loops.
- Broadcaster status remains stuck in `READY`.

### Triage Steps
1. **Check MediaMTX Container**:
   ```bash
   docker ps | grep wavelive-mediamtx
   docker logs --tail 100 wavelive-mediamtx
   ```
2. **Verify Port 1935 Accessibility**:
   ```bash
   nc -zv localhost 1935 || Test-NetConnection -Port 1935 -ComputerName localhost
   ```
3. **Verify Webhook Connectivity**:
   Ensure MediaMTX can reach the NestJS API container:
   ```bash
   docker exec -it wavelive-mediamtx wget -qO- http://api:4000/api/health
   ```
4. **Inspect Stream Key**:
   Check if the artist rotated the key without updating OBS settings. Have the artist rotate and copy the key again from `/studio`.

---

## 2. Incident: Listener Player Displays "Stream Offline" During Active Broadcast

### Symptoms
- Artist is broadcasting in OBS, but web player shows "Waiting for audio..." or "Stream offline".

### Triage Steps
1. **Verify MediaMTX has active paths**:
   ```bash
   curl http://localhost:9997/v3/paths/list
   ```
   Check if the artist's path is listed with `readers` and `ready: true`.
2. **Verify HLS Playlist generation**:
   ```bash
   curl -I http://localhost:8888/<stream-path>/index.m3u8
   ```
   If 404, verify that OBS is sending an audio track (AAC codec). MediaMTX requires at least one track to initialize the HLS playlist.
3. **Check CORS Headers**:
   Ensure `hlsAllowOrigin: '*'` is configured in `mediamtx.yml`.

---

## 3. Incident: Database Connection Exhaustion

### Symptoms
- API responses return `500 Internal Server Error`.
- Logs show `PrismaClientInitializationError` or `Can't reach database server`.

### Triage Steps
1. **Check PostgreSQL status**:
   ```bash
   docker exec -it wavelive-postgres pg_isready -U wavelive
   ```
2. **Inspect active connections**:
   ```sql
   SELECT count(*) FROM pg_stat_activity;
   ```
3. **Restart API container if connection pool leaked**:
   ```bash
   docker restart wavelive-api
   ```

---

## 4. Post-Incident Review Template

- **Summary of Incident**:
- **Root Cause Analysis (5 Whys)**:
- **Detection & Resolution Timeline**:
- **Action Items to Prevent Recurrence**:
