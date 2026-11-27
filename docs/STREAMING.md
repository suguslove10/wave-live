# WaveLive — Audio Streaming Architecture & Pipeline

## 1. Overview

WaveLive uses **MediaMTX** as the core audio media server to bridge RTMP ingest from broadcasters (OBS Studio, FFmpeg, hardware encoders) to HTTP Live Streaming (HLS) for scalable low-latency web playback.

```mermaid
flowchart LR
    subgraph Ingest ["Broadcaster / DJ"]
        OBS["OBS Studio / FFmpeg<br/>Audio: AAC 128-320kbps"]
    end

    subgraph MediaServer ["MediaMTX Ingest & Remux"]
        RTMP[":1935 RTMP Ingest"]
        Remux["Audio Remuxer<br/>Segmenter"]
        HLS[":8888 HLS Server<br/>.m3u8 + .ts segments"]
    end

    subgraph BackendControl ["NestJS Backend"]
        AuthHook["POST /api/streaming/webhook/publish"]
        UnpublishHook["POST /api/streaming/webhook/unpublish"]
        Lifecycle["Broadcast Lifecycle Manager"]
    end

    subgraph Listeners ["Audience"]
        WebPlayer["Browser Player<br/>hls.js / Native Safari"]
    end

    OBS -->|"RTMP Stream<br/>rtmp://localhost:1935/live/{path}?key={key}"| RTMP
    RTMP --> Remux
    Remux --> HLS
    RTMP -->|"runOnPublish"| AuthHook
    AuthHook -->|"Verify Key & Path"| Lifecycle
    Lifecycle -->|"Mark Broadcast LIVE"| Lifecycle
    RTMP -->|"runOnUnpublish"| UnpublishHook
    UnpublishHook -->|"Mark Broadcast ENDED"| Lifecycle
    HLS -->|"Low-latency HLS"| WebPlayer
```

## 2. Ingest Architecture (RTMP)

- **Port**: 1935 (TCP)
- **Path format**: `rtmp://<host>:1935/<stream-path>?key=<stream-key>`
- **Audio Codec**: AAC (Advanced Audio Coding)
- **Sample Rate**: 44.1 kHz or 48.0 kHz
- **Channels**: Stereo (2.0)
- **Bitrate**: 128 kbps (standard) to 320 kbps (audiophile/DJ)

## 3. Playback Architecture (HLS)

- **Port**: 8888 (HTTP)
- **Playlist format**: `http://<host>:8888/<stream-path>/index.m3u8`
- **Segment length**: 1 second (`hlsSegmentDuration: 1s`)
- **Part duration**: 200 milliseconds (`hlsPartDuration: 200ms` for LL-HLS)
- **Segment count in playlist**: 3 segments (`hlsSegmentCount: 3`)
- **Client**: `hls.js` with live sync latency targets:
  ```ts
  const hls = new Hls({
    liveSyncDurationCount: 2,
    liveMaxLatencyDurationCount: 5,
    enableWorker: true,
  });
  ```

## 4. Webhook Authentication Flow

1. Broadcaster starts publishing to `rtmp://localhost:1935/dj-wavelive?key=live_...`.
2. MediaMTX executes `runOnPublish` shell command:
   ```sh
   wget -q -O /dev/null "http://api:4000/api/streaming/webhook/publish?path=$MTX_PATH&query=$MTX_QUERY"
   ```
3. NestJS `StreamingService`:
   - Extracts path and key.
   - Looks up `StreamCredential` by `streamPath`.
   - Compares raw key with bcrypt hash.
   - Transitions `Broadcast` state to `LIVE`.
   - Records `startedAt` timestamp.
4. If unauthorized, backend responds with 401 and logs warning.
5. On disconnect, `runOnUnpublish` triggers `handleUnpublishWebhook`, transitioning broadcast to `ENDED`.

## 5. Latency & Bandwidth Considerations

- **Expected Glass-to-Glass Latency**: 2.5s – 4.5s with 1s HLS segments.
- **Bandwidth Consumption**:
  - Broadcaster: ~160 kbps upstream (audio + RTMP container overhead).
  - 1,000 listeners at 128 kbps: ~128 Mbps aggregate egress.
  - In cloud deployment, AWS CloudFront caches .ts segments with >98% hit ratio, reducing media server egress to ~1.5 Mbps.
