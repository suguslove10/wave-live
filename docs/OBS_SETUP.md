# WaveLive — OBS Studio Setup & Audio Broadcasting Guide

## 1. Prerequisites

- Download and install [OBS Studio](https://obsproject.com/) (version 29 or higher).
- Or install `ffmpeg` for command-line audio streaming.
- An active WaveLive **Artist Account**.

---

## 2. OBS Studio Configuration Step-by-Step

### Step 1: Obtain Your Stream Credentials
1. Log in to WaveLive as an Artist (`/login`).
2. Go to **Artist Studio** (`/studio`).
3. Under **OBS Streaming Credentials**, click **Generate Key** if you don't already have one.
4. Copy the:
   - **RTMP Server URL**: `rtmp://localhost:1935` (or cloud host in production)
   - **Stream Key**: `live_<random-hash>`

### Step 2: Configure OBS Stream Settings
1. In OBS, click **Settings** (bottom-right) → **Stream**.
2. **Service**: Select `Custom...`
3. **Server**: Paste `rtmp://localhost:1935`
4. **Stream Key**: Paste your stream key (e.g. `live_xyz123...`)
5. Click **Apply**.

### Step 3: Configure Recommended Audio Settings
1. In OBS Settings, go to **Output**.
2. Change **Output Mode** to `Advanced`.
3. Go to the **Audio** tab:
   - **Audio Track 1**: Set Bitrate to `128` or `192` (kbps).
   - Name: `Master Audio`
4. Go to **Audio** in the left sidebar:
   - **Sample Rate**: `48 kHz`
   - **Channels**: `Stereo`
5. Click **OK**.

### Step 4: Create a Broadcast Session in WaveLive
1. In WaveLive Studio (`/studio`), fill out the **Create Broadcast Session** form:
   - Title: `My Live DJ Set`
   - Genre: `House`
2. Click **Initialize Broadcast**.
3. Click **Mark Ready**.

### Step 5: Start Streaming in OBS
1. In OBS main window, ensure your Audio Mixer has active audio (e.g., Desktop Audio or Audio Input Capture).
2. Click **Start Streaming**.
3. Within 3 seconds, MediaMTX detects the RTMP feed, executes the authorization webhook, and your broadcast in WaveLive flips to **LIVE**!
4. Navigate to `/listen/<broadcast-id>` or `/live` to hear your real audio playing!

---

## 3. Alternative: Testing With FFmpeg (No OBS Needed)

You can generate a test audio tone directly from your terminal to simulate a real broadcaster:

```bash
# 440 Hz Test Tone with AAC 128k audio over RTMP
ffmpeg -re -f lavfi -i "sine=frequency=440:sample_rate=48000" \
  -c:a aac -b:a 128k -f flv \
  "rtmp://localhost:1935/dj-wavelive?key=live_key_dev_artist123"
```

Or stream an MP3/WAV file from your local disk:

```bash
ffmpeg -re -i "path/to/my_track.mp3" \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -f flv \
  "rtmp://localhost:1935/dj-wavelive?key=live_key_dev_artist123"
```

---

## 4. Troubleshooting

| Issue | Cause | Solution |
|---|---|---|
| OBS Error: "Failed to connect to server" | MediaMTX container not running or port 1935 blocked | Run `docker compose ps` to verify `wavelive-mediamtx` is running. Check port 1935. |
| Broadcast remains in READY status | Stream path or key mismatch in webhook | Ensure stream path matches your artist slug (e.g. `dj-wavelive`). |
| Listener player shows "Waiting for audio..." | HLS segments are still generating (takes ~2 seconds) | Wait 2-3 seconds for MediaMTX to write the first .m3u8 playlist. |
| Distorted or choppy audio | Ingest bitrate exceeds upload bandwidth | Lower audio bitrate in OBS to 128 kbps. |
