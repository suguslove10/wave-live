'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePlayerStore } from '@/stores/player-store';
import { Play, Pause, Volume2, VolumeX, Radio, Users, AlertCircle, Loader2 } from 'lucide-react';
import Hls from 'hls.js';

export function PlayerBar() {
  const {
    currentBroadcast,
    isPlaying,
    volume,
    isMuted,
    listenerCount,
    connectionStatus,
    errorMessage,
    togglePlay,
    setVolume,
    toggleMute,
    setConnectionStatus,
    stop,
  } = usePlayerStore();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  useEffect(() => {
    if (!currentBroadcast) {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    const streamUrl =
      currentBroadcast.hlsUrl ||
      `${process.env.NEXT_PUBLIC_HLS_URL || 'http://localhost:8888'}/${currentBroadcast.streamPath}/index.m3u8`;

    setConnectionStatus('loading');

    if (Hls.isSupported()) {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }

      const hls = new Hls({
        liveSyncDurationCount: 2,
        liveMaxLatencyDurationCount: 5,
        enableWorker: true,
      });
      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(audio);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setConnectionStatus('connected');
        if (isPlaying) {
          audio.play().catch(() => setConnectionStatus('buffering'));
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              setConnectionStatus('offline', 'Stream offline or connecting...');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              setConnectionStatus('buffering');
              hls.recoverMediaError();
              break;
            default:
              setConnectionStatus('error', 'Playback error');
              hls.destroy();
              break;
          }
        }
      });
    } else if (audio.canPlayType('application/vnd.apple.mpegurl')) {
      // Native Safari HLS
      audio.src = streamUrl;
      audio.addEventListener('loadedmetadata', () => {
        setConnectionStatus('connected');
        if (isPlaying) audio.play();
      });
      audio.addEventListener('error', () => {
        setConnectionStatus('offline', 'Stream offline');
      });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [currentBroadcast?.id, currentBroadcast?.streamPath]);

  // Handle play/pause
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPlaying]);

  // Handle volume & mute
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  if (!currentBroadcast) return null;

  return (
    <aside aria-label="Audio Player" className="fixed bottom-0 left-0 right-0 z-50 bg-surface-card/95 backdrop-blur-xl border-t border-surface-border shadow-2xl">
      <audio ref={audioRef} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Broadcast & Artist Info */}
        <div className="flex items-center gap-3 min-w-0 max-w-[35%]">
          <div className="relative w-12 h-12 rounded-lg bg-surface-elevated border border-surface-border overflow-hidden flex-shrink-0">
            {currentBroadcast.coverImage ? (
              <img
                src={currentBroadcast.coverImage}
                alt={currentBroadcast.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-brand-900/40 text-brand-400">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
            )}
            <div className="absolute top-1 left-1">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <Link
              href={`/listen/${currentBroadcast.id}`}
              className="text-sm font-semibold text-white truncate block hover:text-brand-300 transition-colors"
            >
              {currentBroadcast.title}
            </Link>
            <Link
              href={`/artists/${currentBroadcast.artist.slug}`}
              className="text-xs text-gray-400 truncate block hover:text-gray-200"
            >
              {currentBroadcast.artist.displayName}
            </Link>
          </div>
        </div>

        {/* Center: Controls & Stream Status */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="w-11 h-11 rounded-full bg-brand-600 hover:bg-brand-500 text-white flex items-center justify-center shadow-lg shadow-brand-600/30 transition-transform active:scale-95"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {connectionStatus === 'loading' && (
              <span className="text-yellow-400 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Connecting...
              </span>
            )}
            {connectionStatus === 'connected' && (
              <span className="text-emerald-400 flex items-center gap-1 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Live Audio
              </span>
            )}
            {connectionStatus === 'offline' && (
              <span className="text-orange-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Waiting for audio...
              </span>
            )}
            {connectionStatus === 'error' && (
              <span className="text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Error
              </span>
            )}
          </div>
        </div>

        {/* Right: Volume & Listener Presence */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-300 bg-surface-elevated px-2.5 py-1 rounded-full border border-surface-border">
            <Users className="w-3.5 h-3.5 text-brand-400" />
            <span>{listenerCount} listening</span>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="p-1.5 text-gray-400 hover:text-white transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-20 accent-brand-500 cursor-pointer h-1.5 bg-surface-border rounded-lg"
            />
          </div>

          <button
            onClick={stop}
            className="text-xs text-gray-500 hover:text-gray-300 ml-2"
            title="Close player"
          >
            ✕
          </button>
        </div>
      </div>
    </aside>
  );
}
