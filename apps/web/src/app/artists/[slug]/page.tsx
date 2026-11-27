'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { BroadcastCard } from '@/components/cards/BroadcastCard';
import { Users, Radio, UserPlus, UserCheck, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ArtistProfilePage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: artist, isLoading } = useQuery({
    queryKey: ['artist-profile', slug],
    queryFn: () => api.get<any>(`/artists/${slug}`),
    enabled: !!slug,
  });

  const { data: followStatus } = useQuery({
    queryKey: ['artist-follow', artist?.id],
    queryFn: () => api.get<{ isFollowing: boolean }>(`/artists/${artist.id}/is-following`),
    enabled: !!artist?.id && !!user,
  });

  const isFollowing = !!followStatus?.isFollowing;

  const followMutation = useMutation({
    mutationFn: () =>
      isFollowing
        ? api.delete(`/artists/${artist.id}/follow`)
        : api.post(`/artists/${artist.id}/follow`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artist-follow', artist.id] });
      queryClient.invalidateQueries({ queryKey: ['artist-profile', slug] });
      toast.success(isFollowing ? 'Unfollowed artist' : 'Following artist!');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Action failed');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center text-gray-400">
        Loading artist profile...
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center text-gray-400">
        Artist @{slug} not found.
      </div>
    );
  }

  const liveBroadcast = artist.broadcasts?.find((b: any) => b.status === 'LIVE');
  const pastBroadcasts = artist.broadcasts?.filter((b: any) => b.status !== 'LIVE') || [];

  return (
    <div className="space-y-8 pb-12">
      {/* Banner / Cover Image */}
      <div className="relative h-64 md:h-80 w-full bg-gradient-to-r from-brand-950 via-surface-card to-surface-base border-b border-surface-border overflow-hidden">
        {artist.coverImage && (
          <img
            src={artist.coverImage}
            alt={artist.displayName}
            className="w-full h-full object-cover opacity-50"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface-base via-surface-base/30 to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 relative z-10">
        <div className="flex flex-col md:flex-row items-center md:items-end gap-6 bg-surface-card/90 backdrop-blur-md p-6 rounded-2xl border border-surface-border shadow-2xl">
          {/* Avatar */}
          <div className="w-28 h-28 md:w-36 md:h-36 rounded-full overflow-hidden border-4 border-surface-card shadow-xl flex-shrink-0 bg-surface-elevated">
            {artist.avatar ? (
              <img
                src={artist.avatar}
                alt={artist.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-brand-900 text-brand-300 font-extrabold text-4xl">
                {artist.displayName[0]}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              {artist.displayName}
            </h1>
            <p className="text-xs text-brand-400 font-medium mt-0.5">@{artist.slug}</p>
            <p className="text-sm text-gray-300 mt-2 max-w-2xl">{artist.bio || 'Resident Broadcaster on WaveLive'}</p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-3 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <Users className="w-4 h-4 text-brand-400" />
                <strong className="text-white">{artist.followerCount}</strong> followers
              </span>
              <span>•</span>
              <div className="flex gap-1.5">
                {artist.genres?.map((g: string) => (
                  <span
                    key={g}
                    className="px-2 py-0.5 rounded-full bg-surface-elevated text-gray-300 border border-surface-border"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {user && (
              <button
                onClick={() => followMutation.mutate()}
                disabled={followMutation.isPending}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg ${
                  isFollowing
                    ? 'bg-surface-elevated hover:bg-surface-hover text-gray-300 border border-surface-border'
                    : 'bg-brand-600 hover:bg-brand-500 text-white shadow-brand-600/30'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="w-4 h-4 text-emerald-400" /> Following
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" /> Follow
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* If artist is currently live */}
        {liveBroadcast && (
          <div className="p-6 rounded-2xl bg-gradient-to-r from-red-950/40 via-surface-card to-surface-card border border-red-500/30 shadow-xl">
            <div className="flex items-center gap-2 text-red-400 font-bold text-xs uppercase tracking-wider mb-2">
              <Radio className="w-4 h-4 animate-pulse" /> Broadcasting Live Now
            </div>
            <BroadcastCard broadcast={liveBroadcast} />
          </div>
        )}

        {/* Past Broadcasts */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Past Recordings & Broadcasts</h2>
          {pastBroadcasts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastBroadcasts.map((broadcast: any) => (
                <BroadcastCard key={broadcast.id} broadcast={broadcast} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-surface-border p-8 text-center text-gray-500 text-sm">
              No recorded broadcasts yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
