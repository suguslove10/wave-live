'use client';

import React from 'react';
import Link from 'next/link';
import { usePlayerStore } from '@/stores/player-store';
import { LiveBadge } from '../ui/LiveBadge';
import { Play, Users, Radio } from 'lucide-react';

interface BroadcastCardProps {
  broadcast: {
    id: string;
    title: string;
    genre?: string | null;
    coverImage?: string | null;
    status: string;
    listenerCount: number;
    streamPath?: string | null;
    artistProfile?: {
      displayName: string;
      slug: string;
      avatar?: string | null;
    } | null;
  };
}

export function BroadcastCard({ broadcast }: { broadcast: BroadcastCardProps['broadcast'] }) {
  const { setBroadcast, currentBroadcast, isPlaying, togglePlay } = usePlayerStore();
  const isCurrentlyPlaying = currentBroadcast?.id === broadcast.id && isPlaying;

  const handlePlayClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (currentBroadcast?.id === broadcast.id) {
      togglePlay();
    } else {
      setBroadcast({
        id: broadcast.id,
        title: broadcast.title,
        streamPath: broadcast.streamPath || broadcast.artistProfile?.slug || '',
        coverImage: broadcast.coverImage,
        artist: {
          displayName: broadcast.artistProfile?.displayName || 'Artist',
          slug: broadcast.artistProfile?.slug || '',
          avatar: broadcast.artistProfile?.avatar,
        },
      });
    }
  };

  const isLive = broadcast.status === 'LIVE';

  return (
    <div className="group relative rounded-xl bg-surface-card border border-surface-border hover:border-brand-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-brand-500/5 overflow-hidden flex flex-col">
      {/* Cover Image Container */}
      <div className="relative aspect-video w-full bg-surface-elevated overflow-hidden">
        {broadcast.coverImage ? (
          <img
            src={broadcast.coverImage}
            alt={broadcast.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-elevated to-brand-950/40 text-brand-400">
            <Radio className="w-12 h-12 opacity-60" />
          </div>
        )}

        {/* Live Badge & Listener Count Overlays */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
          {isLive ? (
            <LiveBadge />
          ) : (
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-black/60 text-gray-300 border border-white/10">
              {broadcast.status}
            </span>
          )}
        </div>

        {isLive && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-black/60 backdrop-blur-md text-white border border-white/10">
            <Users className="w-3 h-3 text-brand-400" />
            <span>{broadcast.listenerCount}</span>
          </div>
        )}

        {/* Play Overlay Button */}
        <button
          onClick={handlePlayClick}
          className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-brand-600/90 hover:bg-brand-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100 shadow-xl"
          title={isCurrentlyPlaying ? 'Pause' : 'Listen Now'}
        >
          <Play className="w-6 h-6 ml-0.5" />
        </button>
      </div>

      {/* Info Container */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            {broadcast.genre && (
              <span className="text-[11px] font-semibold text-brand-400 uppercase tracking-wider">
                {broadcast.genre}
              </span>
            )}
          </div>

          <Link href={`/listen/${broadcast.id}`} className="block">
            <h3 className="font-bold text-white text-base line-clamp-1 group-hover:text-brand-300 transition-colors">
              {broadcast.title}
            </h3>
          </Link>
        </div>

        {broadcast.artistProfile && (
          <Link
            href={`/artists/${broadcast.artistProfile.slug}`}
            className="flex items-center gap-2 mt-3 pt-3 border-t border-surface-border text-xs text-gray-400 hover:text-white transition-colors"
          >
            <div className="w-5 h-5 rounded-full bg-surface-elevated overflow-hidden flex-shrink-0">
              {broadcast.artistProfile.avatar ? (
                <img
                  src={broadcast.artistProfile.avatar}
                  alt={broadcast.artistProfile.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-brand-900 text-brand-300 flex items-center justify-center text-[10px] font-bold">
                  {broadcast.artistProfile.displayName[0]}
                </div>
              )}
            </div>
            <span className="truncate font-medium">{broadcast.artistProfile.displayName}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
