'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ArtistCard } from '@/components/cards/ArtistCard';
import { Users, Search } from 'lucide-react';

export default function ArtistsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['artists-all', selectedGenre, searchQuery],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedGenre) params.set('genre', selectedGenre);
      if (searchQuery) params.set('search', searchQuery);
      return api.get<{ artists: any[] }>(`/artists?${params.toString()}`);
    },
  });

  const artists = data?.artists || [];
  const GENRES = ['All', 'House', 'Techno', 'Electronic', 'Drum & Bass', 'Lo-Fi'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
          <Users className="w-8 h-8 text-brand-500" />
          Broadcasters & DJs
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Discover creators, resident DJs, and live performers streaming on WaveLive.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-surface-card p-4 rounded-xl border border-surface-border">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {GENRES.map((genre) => {
            const isSelected = (genre === 'All' && !selectedGenre) || selectedGenre === genre;
            return (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre === 'All' ? '' : genre)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex-shrink-0 ${
                  isSelected
                    ? 'bg-brand-600 text-white'
                    : 'bg-surface-elevated text-gray-400 hover:text-white'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by artist name..."
            className="w-full bg-surface-elevated border border-surface-border rounded-lg pl-9 pr-4 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Artists Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-surface-card animate-pulse" />
          ))}
        </div>
      ) : artists.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {artists.map((artist) => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-surface-border p-12 text-center bg-surface-card/40">
          <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-300">No artists found</h3>
        </div>
      )}
    </div>
  );
}
