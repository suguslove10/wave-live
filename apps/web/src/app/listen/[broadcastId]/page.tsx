'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { usePlayerStore } from '@/stores/player-store';
import { ChatPanel } from '@/components/chat/ChatPanel';
import { SongRequestForm } from '@/components/song-requests/SongRequestForm';
import { LiveBadge } from '@/components/ui/LiveBadge';
import { Play, Pause, Radio, Users, Volume2, Music2 } from 'lucide-react';

export default function ListenRoomPage() {
  const params = useParams();
  const broadcastId = params?.broadcastId as string;

  const { currentBroadcast, isPlaying, setBroadcast, togglePlay } = usePlayerStore();

  const { data: broadcast, isLoading } = useQuery({
    queryKey: ['broadcast-detail', broadcastId],
    queryFn: () => api.get<any>(`/broadcasts/${broadcastId}`),
    enabled: !!broadcastId,
    refetchInterval: 10000, // Refresh status periodically
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-gray-400">
        Loading live listening room...
      </div>
    );
  }

  if (!broadcast) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-gray-400">
        Broadcast not found.
      </div>
    );
  }

  const isCurrentInPlayer = currentBroadcast?.id === broadcast.id;
  const isAudioPlaying = isCurrentInPlayer && isPlaying;

  const handleTuneIn = () => {
    if (isCurrentInPlayer) {
      togglePlay();
    } else {
      setBroadcast({
        id: broadcast.id,
        title: broadcast.title,
        streamPath: broadcast.streamPath || broadcast.artistProfile?.slug || '',
        hlsUrl: broadcast.hlsUrl,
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Player & Stream Info (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main Visual Player Card */}
          <div className="relative rounded-2xl overflow-hidden bg-surface-card border border-surface-border shadow-2xl">
            {/* Background Cover */}
            <div className="relative aspect-video w-full bg-surface-elevated overflow-hidden">
              {broadcast.coverImage ? (
                <img
                  src={broadcast.coverImage}
                  alt={broadcast.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-950 to-surface-elevated text-brand-400">
                  <Radio className="w-20 h-20 opacity-60" />
                </div>
              )}

              {/* Status Header Overlay */}
              <div className="absolute top-4 left-4 flex items-center gap-2">
                {isLive ? (
                  <LiveBadge />
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/60 text-gray-300 border border-white/10">
                    {broadcast.status}
                  </span>
                )}
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/60 text-brand-300 border border-white/10">
                  {broadcast.genre || 'Electronic'}
                </span>
              </div>

              {/* Listener count overlay */}
              <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-black/60 backdrop-blur-md text-white border border-white/10">
                <Users className="w-4 h-4 text-brand-400" />
                <span>{broadcast.listenerCount} listening</span>
              </div>

              {/* Big Central Play Button */}
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  onClick={handleTuneIn}
                  className="w-20 h-20 rounded-full bg-brand-600 hover:bg-brand-500 text-white flex items-center justify-center shadow-2xl shadow-brand-600/50 hover:scale-105 active:scale-95 transition-all"
                  title={isAudioPlaying ? 'Pause Audio' : 'Start Audio Stream'}
                >
                  {isAudioPlaying ? (
                    <Pause className="w-9 h-9" />
                  ) : (
                    <Play className="w-9 h-9 ml-1" />
                  )}
                </button>
              </div>

              {/* Wave audio visualizer bar */}
              {isAudioPlaying && (
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-center gap-1 h-6">
                  {[...Array(24)].map((_, i) => (
                    <div
                      key={i}
                      className="w-1.5 bg-brand-400 rounded-full animate-sound-bar"
                      style={{
                        animationDelay: `${(i * 0.08) % 1}s`,
                        animationDuration: `${0.6 + ((i * 3) % 5) * 0.1}s`,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Stream Metadata Info */}
            <div className="p-6 space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-white tracking-tight">
                  {broadcast.title}
                </h1>
                <p className="text-sm text-gray-400 mt-1">{broadcast.description}</p>
              </div>

              {broadcast.artistProfile && (
                <div className="flex items-center gap-3 pt-4 border-t border-surface-border">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-surface-elevated">
                    {broadcast.artistProfile.avatar ? (
                      <img
                        src={broadcast.artistProfile.avatar}
                        alt={broadcast.artistProfile.displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-brand-900 text-brand-300 flex items-center justify-center font-bold">
                        {broadcast.artistProfile.displayName[0]}
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white">
                      {broadcast.artistProfile.displayName}
                    </h4>
                    <p className="text-xs text-brand-400">@{broadcast.artistProfile.slug}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Song Request Form */}
          <SongRequestForm broadcastId={broadcast.id} />
        </div>

        {/* Right Column: Live Chat (1 col) */}
        <div className="h-[600px] lg:h-[750px]">
          <ChatPanel broadcastId={broadcast.id} />
        </div>
      </div>
    </div>
  );
}
