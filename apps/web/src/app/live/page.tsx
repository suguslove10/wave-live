'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { BroadcastCard } from '@/components/cards/BroadcastCard';
import { Radio, Search, Filter } from 'lucide-react';

export default function LivePage() {
  const [selectedGenre, setSelectedGenre] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['broadcasts-list', selectedGenre],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedGenre) params.set('genre', selectedGenre);
      return api.get<{ broadcasts: any[] }>(`/broadcasts?${params.toString()}`);
    },
  });

  const broadcasts = data?.broadcasts || [];
  const filtered = broadcasts.filter((b) =>
    b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.artistProfile?.displayName?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const GENRES = ['All', 'House', 'Techno', 'Electronic', 'Drum & Bass', 'Lo-Fi', 'Ambient'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
          <Radio className="w-8 h-8 text-brand-500" />
          Live & Recent Broadcasts
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Explore active DJ sessions and archived broadcasts from platform creators.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between bg-surface-card p-4 rounded-xl border border-surface-border">
        {/* Genre Pills */}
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

        {/* Search */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search broadcasts or artists..."
            className="w-full bg-surface-elevated border border-surface-border rounded-lg pl-9 pr-4 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Broadcasts Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-surface-card animate-pulse" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((broadcast) => (
            <BroadcastCard key={broadcast.id} broadcast={broadcast} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-surface-border p-12 text-center bg-surface-card/40">
          <Radio className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-300">No broadcasts found</h3>
          <p className="text-xs text-gray-500 mt-1">Try selecting another genre or clearing your search.</p>
        </div>
      )}
    </div>
  );
}
