'use client';

import React from 'react';
import Link from 'next/link';
import { Users, Radio } from 'lucide-react';

interface ArtistCardProps {
  artist: {
    id: string;
    slug: string;
    displayName: string;
    bio?: string | null;
    avatar?: string | null;
    genres: string[];
    followerCount: number;
    broadcasts?: Array<{
      id: string;
      title: string;
      status: string;
      listenerCount: number;
    }>;
  };
}

export function ArtistCard({ artist }: ArtistCardProps) {
  const isCurrentlyLive = artist.broadcasts?.some((b) => b.status === 'LIVE');

  return (
    <Link
      href={`/artists/${artist.slug}`}
      className="group relative rounded-xl bg-surface-card border border-surface-border hover:border-brand-500/40 p-5 flex flex-col items-center text-center transition-all duration-300 hover:shadow-xl hover:shadow-brand-500/5 hover:-translate-y-1"
    >
      {/* Avatar Container with live ring indicator */}
      <div className="relative mb-4">
        <div
          className={`w-24 h-24 rounded-full overflow-hidden border-2 ${
            isCurrentlyLive
              ? 'border-red-500 ring-4 ring-red-500/20 animate-pulse'
              : 'border-surface-border group-hover:border-brand-500 transition-colors'
          } bg-surface-elevated`}
        >
          {artist.avatar ? (
            <img
              src={artist.avatar}
              alt={artist.displayName}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-brand-900/60 text-brand-300 font-extrabold text-2xl">
              {artist.displayName[0]}
            </div>
          )}
        </div>

        {isCurrentlyLive && (
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 shadow-md">
            <Radio className="w-2.5 h-2.5 animate-pulse" />
            Live
          </div>
        )}
      </div>

      <h3 className="font-bold text-white text-base group-hover:text-brand-300 transition-colors truncate max-w-full">
        {artist.displayName}
      </h3>

      <p className="text-xs text-gray-400 mt-1 line-clamp-2 max-w-xs">
        {artist.bio || `@${artist.slug}`}
      </p>

      {/* Genres pills */}
      <div className="flex flex-wrap justify-center gap-1.5 mt-3">
        {artist.genres.slice(0, 3).map((g) => (
          <span
            key={g}
            className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface-elevated text-gray-300 border border-surface-border"
          >
            {g}
          </span>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-surface-border w-full flex items-center justify-center gap-1 text-xs text-gray-400">
        <Users className="w-3.5 h-3.5 text-brand-400" />
        <span>{artist.followerCount} followers</span>
      </div>
    </Link>
  );
}
