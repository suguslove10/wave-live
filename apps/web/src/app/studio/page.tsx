'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  Mic2,
  Radio,
  Key,
  Copy,
  RotateCw,
  Play,
  Square,
  Users,
  Settings,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function StudioDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Broadcast creation form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('House');
  const [coverImage, setCoverImage] = useState('');
  const [revealedStreamKey, setRevealedStreamKey] = useState<string | null>(null);

  // Fetch credentials info
  const { data: credsInfo } = useQuery({
    queryKey: ['streaming-credentials-info'],
    queryFn: () => api.get<any>('/streaming/credentials/info'),
  });

  // Fetch active/recent broadcasts
  const { data: myProfile } = useQuery({
    queryKey: ['artist-my-profile'],
    queryFn: () => api.get<any>('/artists/profile/me'),
  });

  // Fetch active song requests if broadcasting
  const currentBroadcast = myProfile?.broadcasts?.find(
    (b: any) => b.status === 'LIVE' || b.status === 'READY',
  );

  const { data: songRequestsData } = useQuery({
    queryKey: ['studio-song-requests', currentBroadcast?.id],
    queryFn: () =>
      api.get<{ requests: any[] }>(`/broadcasts/${currentBroadcast.id}/song-requests`),
    enabled: !!currentBroadcast?.id,
    refetchInterval: 5000,
  });

  // Rotate Key Mutation
  const rotateKeyMutation = useMutation({
    mutationFn: () => api.post<any>('/streaming/credentials/rotate'),
    onSuccess: (data) => {
      setRevealedStreamKey(data.streamKey);
      queryClient.invalidateQueries({ queryKey: ['streaming-credentials-info'] });
      toast.success('Generated new stream key! Copy it now.');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Key rotation failed');
    },
  });

  // Create Broadcast Mutation
  const createBroadcastMutation = useMutation({
    mutationFn: () =>
      api.post<any>('/broadcasts', {
        title,
        description,
        genre,
        coverImage: coverImage || undefined,
      }),
    onSuccess: (data) => {
      toast.success('Broadcast created! Mark READY and publish via OBS.');
      queryClient.invalidateQueries({ queryKey: ['artist-my-profile'] });
      setTitle('');
      setDescription('');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to create broadcast');
    },
  });

  // Mark Ready Mutation
  const markReadyMutation = useMutation({
    mutationFn: (id: string) => api.post(`/broadcasts/${id}/ready`),
    onSuccess: () => {
      toast.success('Broadcast marked READY! Start streaming audio from OBS.');
      queryClient.invalidateQueries({ queryKey: ['artist-my-profile'] });
    },
  });

  // End Broadcast Mutation
  const endBroadcastMutation = useMutation({
    mutationFn: (id: string) => api.post(`/broadcasts/${id}/end`),
    onSuccess: () => {
      toast.success('Broadcast ended.');
      queryClient.invalidateQueries({ queryKey: ['artist-my-profile'] });
    },
  });

  // Update Song Request Status Mutation
  const updateSongStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/song-requests/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-song-requests'] });
      toast.success('Request status updated');
    },
  });

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  const requests = songRequestsData?.requests || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Studio Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-brand-950 via-surface-card to-surface-card p-6 rounded-2xl border border-brand-500/30 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-lg">
            <Mic2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Artist Broadcast Studio</h1>
            <p className="text-xs text-gray-400">Manage stream sessions, OBS credentials, and live listener requests.</p>
          </div>
        </div>

        {currentBroadcast?.status === 'LIVE' && (
          <div className="flex items-center gap-3 bg-red-600/20 border border-red-500/30 px-4 py-2 rounded-xl">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
            <span className="text-sm font-bold text-red-400">BROADCASTING LIVE</span>
            <span className="text-xs text-gray-300">({currentBroadcast.listenerCount} listeners)</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: OBS Ingest Credentials & Setup Guide (1 col) */}
        <div className="space-y-6">
          {/* Stream Credentials Card */}
          <div className="bg-surface-card rounded-2xl border border-surface-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-brand-400" />
                OBS Streaming Credentials
              </h3>
              <button
                onClick={() => rotateKeyMutation.mutate()}
                disabled={rotateKeyMutation.isPending}
                className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 font-semibold"
                title="Rotate Key"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Generate Key
              </button>
            </div>

            <p className="text-xs text-gray-400">
              Configure OBS Studio with these settings to broadcast real live audio to WaveLive.
            </p>

            {/* RTMP Server URL */}
            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                RTMP Server URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={credsInfo?.rtmpUrl || 'rtmp://localhost:1935'}
                  className="w-full bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-xs text-white font-mono"
                />
                <button
                  onClick={() =>
                    copyToClipboard(credsInfo?.rtmpUrl || 'rtmp://localhost:1935', 'RTMP URL')
                  }
                  className="p-2 bg-surface-elevated hover:bg-surface-hover rounded-lg text-gray-300"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Stream Key / Path */}
            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Stream Key
              </label>
              {revealedStreamKey ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={revealedStreamKey}
                      className="w-full bg-emerald-950/30 border border-emerald-500/40 rounded-lg px-3 py-2 text-xs text-emerald-400 font-mono"
                    />
                    <button
                      onClick={() => copyToClipboard(revealedStreamKey, 'Stream Key')}
                      className="p-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-yellow-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Copy now. Key is not stored in plaintext!
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    readOnly
                    value="••••••••••••••••••••••••"
                    className="w-full bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-xs text-gray-500 font-mono"
                  />
                  <button
                    onClick={() => rotateKeyMutation.mutate()}
                    className="px-3 py-2 bg-brand-600 hover:bg-brand-500 rounded-lg text-xs font-bold text-white whitespace-nowrap"
                  >
                    Reveal / Rotate
                  </button>
                </div>
              )}
            </div>

            {/* Stream Path */}
            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Stream Path
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={credsInfo?.streamPath || user?.username || 'live'}
                  className="w-full bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-xs text-white font-mono"
                />
              </div>
            </div>

            {/* OBS Quick Instructions */}
            <div className="pt-4 border-t border-surface-border space-y-2 text-xs text-gray-400">
              <h4 className="font-bold text-white text-xs">OBS Setup Guide:</h4>
              <ol className="list-decimal list-inside space-y-1 text-[11px]">
                <li>Open OBS Settings → Stream.</li>
                <li>Set Service to <strong>Custom...</strong></li>
                <li>Paste the RTMP Server into <strong>Server</strong>.</li>
                <li>Paste the Stream Key into <strong>Stream Key</strong>.</li>
                <li>Under Output → Audio, set bitrate to <strong>128 kbps AAC</strong>.</li>
                <li>Click <strong>Start Streaming</strong> in OBS!</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Center & Right Column: Broadcast Controls & Song Requests (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Current Broadcast Session Card */}
          {currentBroadcast ? (
            <div className="bg-surface-card rounded-2xl border border-surface-border p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                    Active Session
                  </span>
                  <h2 className="text-xl font-extrabold text-white">{currentBroadcast.title}</h2>
                </div>

                <div className="flex items-center gap-2">
                  {currentBroadcast.status === 'CREATED' && (
                    <button
                      onClick={() => markReadyMutation.mutate(currentBroadcast.id)}
                      disabled={markReadyMutation.isPending}
                      className="flex items-center gap-1.5 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded-xl text-xs font-bold shadow-md"
                    >
                      <Play className="w-3.5 h-3.5" /> Mark Ready
                    </button>
                  )}

                  {currentBroadcast.status === 'READY' && (
                    <div className="flex items-center gap-2 text-yellow-400 text-xs font-semibold px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                      <Radio className="w-4 h-4 animate-spin" /> Ready for OBS stream input...
                    </div>
                  )}

                  <button
                    onClick={() => endBroadcastMutation.mutate(currentBroadcast.id)}
                    disabled={endBroadcastMutation.isPending}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold shadow-md"
                  >
                    <Square className="w-3.5 h-3.5" /> End Broadcast
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-surface-border text-center">
                <div className="p-3 bg-surface-elevated rounded-xl">
                  <div className="text-lg font-extrabold text-white">
                    {currentBroadcast.listenerCount}
                  </div>
                  <div className="text-[11px] text-gray-400">Active Listeners</div>
                </div>
                <div className="p-3 bg-surface-elevated rounded-xl">
                  <div className="text-lg font-extrabold text-white">
                    {currentBroadcast.peakListenerCount}
                  </div>
                  <div className="text-[11px] text-gray-400">Peak Listeners</div>
                </div>
                <div className="p-3 bg-surface-elevated rounded-xl">
                  <div className="text-lg font-extrabold text-brand-400">
                    {currentBroadcast.status}
                  </div>
                  <div className="text-[11px] text-gray-400">Status</div>
                </div>
              </div>
            </div>
          ) : (
            /* Create New Broadcast Session */
            <div className="bg-surface-card rounded-2xl border border-surface-border p-6">
              <h2 className="text-lg font-bold text-white mb-1">Create Broadcast Session</h2>
              <p className="text-xs text-gray-400 mb-6">
                Prepare a title and genre before starting your live set.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createBroadcastMutation.mutate();
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Broadcast Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Sunset Sessions #12: Deep House"
                    className="w-full bg-surface-elevated border border-surface-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Genre</label>
                    <select
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full bg-surface-elevated border border-surface-border rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                    >
                      {['House', 'Techno', 'Electronic', 'Drum & Bass', 'Lo-Fi', 'Ambient'].map(
                        (g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">
                      Cover Art URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={coverImage}
                      onChange={(e) => setCoverImage(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-surface-elevated border border-surface-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What tracks or vibe are you featuring in this set?"
                    className="w-full bg-surface-elevated border border-surface-border rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={createBroadcastMutation.isPending || !title}
                  className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-600/30 transition-all disabled:opacity-50"
                >
                  {createBroadcastMutation.isPending ? 'Creating...' : 'Initialize Broadcast'}
                </button>
              </form>
            </div>
          )}

          {/* Song Requests Moderation List */}
          <div className="bg-surface-card rounded-2xl border border-surface-border p-6 space-y-4">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-400" />
              Listener Song Requests ({requests.length})
            </h3>

            {requests.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-xs">
                No song requests received yet for this session.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 bg-surface-elevated rounded-xl border border-surface-border flex items-center justify-between text-xs gap-3"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {req.songTitle}{' '}
                        <span className="font-normal text-gray-400">by {req.songArtist}</span>
                      </div>
                      <div className="text-[11px] text-gray-500">
                        Requested by @{req.user?.username} • Status:{' '}
                        <strong className="text-brand-300">{req.status}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {req.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() =>
                              updateSongStatusMutation.mutate({ id: req.id, status: 'APPROVED' })
                            }
                            className="px-2 py-1 rounded bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() =>
                              updateSongStatusMutation.mutate({ id: req.id, status: 'REJECTED' })
                            }
                            className="px-2 py-1 rounded bg-red-600/20 text-red-400 border border-red-500/30 font-semibold"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {req.status === 'APPROVED' && (
                        <button
                          onClick={() =>
                            updateSongStatusMutation.mutate({ id: req.id, status: 'PLAYED' })
                          }
                          className="px-2 py-1 rounded bg-brand-600 text-white font-semibold"
                        >
                          Mark Played
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
