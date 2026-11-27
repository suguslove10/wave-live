'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { BroadcastCard } from '@/components/cards/BroadcastCard';
import { ArtistCard } from '@/components/cards/ArtistCard';
import { Radio, Users, Sparkles, Music2, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const { data: liveData, isLoading: isLiveLoading } = useQuery({
    queryKey: ['broadcasts-live'],
    queryFn: () => api.get<{ broadcasts: any[] }>('/broadcasts/live'),
  });

  const { data: allBroadcastsData } = useQuery({
    queryKey: ['broadcasts-all'],
    queryFn: () => api.get<{ broadcasts: any[] }>('/broadcasts?limit=6'),
  });

  const { data: artistsData } = useQuery({
    queryKey: ['artists-popular'],
    queryFn: () => api.get<{ artists: any[] }>('/artists?limit=4'),
  });

  const liveBroadcasts = liveData?.broadcasts || [];
  const recentBroadcasts = allBroadcastsData?.broadcasts || [];
  const artists = artistsData?.artists || [];
  const featured = liveBroadcasts[0] || recentBroadcasts[0];

  const GENRES = ['House', 'Techno', 'Electronic', 'Drum & Bass', 'Lo-Fi', 'Ambient'];

  return (
    <div className="space-y-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Section */}
      <section className="relative rounded-2xl bg-gradient-to-br from-brand-950 via-surface-card to-surface-base border border-surface-border p-8 md:p-12 overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/10 text-brand-400 border border-brand-500/20 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Live Audio Broadcasting Redefined
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Immerse in Live DJ Sets & Broadcasts.
          </h1>
          <p className="mt-4 text-base md:text-lg text-gray-300">
            Tune in to live artist streams directly from OBS, interact through real-time chat, request songs, and discover electronic music culture.
          </p>

          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/live"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm shadow-lg shadow-brand-600/30 transition-all hover:scale-105"
            >
              <Radio className="w-4 h-4 animate-pulse" />
              Tune In Live
            </Link>
            <Link
              href="/studio"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-surface-elevated hover:bg-surface-hover text-white font-semibold text-sm border border-surface-border transition-all"
            >
              <Music2 className="w-4 h-4" />
              Start Broadcasting
            </Link>
          </div>
        </div>

        {/* Featured Live Tile (if available) */}
        {featured && (
          <div className="hidden lg:block absolute right-12 top-1/2 -translate-y-1/2 w-80">
            <div className="text-xs font-semibold text-brand-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5" /> Featured Stream
            </div>
            <BroadcastCard broadcast={featured} />
          </div>
        )}
      </section>

      {/* Live Now Section */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-red-500 animate-ping"></div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Live Right Now</h2>
          </div>
          <Link
            href="/live"
            className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLiveLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-xl bg-surface-card animate-pulse" />
            ))}
          </div>
        ) : liveBroadcasts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveBroadcasts.map((broadcast) => (
              <BroadcastCard key={broadcast.id} broadcast={broadcast} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-surface-border p-8 text-center bg-surface-card/40">
            <Radio className="w-10 h-10 text-gray-500 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-300">No Artists Currently Live</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
              Start a broadcast in your studio with OBS to appear live here, or browse recent recordings below.
            </p>
          </div>
        )}
      </section>

      {/* Browse by Genre */}
      <section>
        <h2 className="text-xl font-bold text-white mb-4">Browse by Genre</h2>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((genre) => (
            <Link
              key={genre}
              href={`/live?genre=${encodeURIComponent(genre)}`}
              className="px-4 py-2 rounded-xl bg-surface-card hover:bg-surface-elevated text-sm font-medium text-gray-300 hover:text-white border border-surface-border transition-colors"
            >
              {genre}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Artists */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white tracking-tight">Popular Broadcasters</h2>
          <Link
            href="/artists"
            className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1"
          >
            Explore all artists <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {artists.map((artist) => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </div>
      </section>
    </div>
  );
}
