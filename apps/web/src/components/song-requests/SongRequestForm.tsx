'use client';

import React, { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Music, Send, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export function SongRequestForm({ broadcastId }: { broadcastId: string }) {
  const { user } = useAuth();
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [link, setLink] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim() || !songArtist.trim()) {
      toast.error('Song title and artist name are required');
      return;
    }

    if (!user) {
      toast.error('Please log in to request tracks');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post(`/broadcasts/${broadcastId}/song-requests`, {
        songTitle: songTitle.trim(),
        songArtist: songArtist.trim(),
        link: link.trim() || undefined,
      });

      toast.success('Song request submitted to artist!');
      setSongTitle('');
      setSongArtist('');
      setLink('');
      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 4000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit song request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-surface-card rounded-xl border border-surface-border p-4">
      <div className="flex items-center gap-2 mb-3">
        <Music className="w-4 h-4 text-brand-400" />
        <h4 className="font-bold text-sm text-white">Request a Song</h4>
      </div>

      {isSuccess ? (
        <div className="flex items-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Your request has been queued for the artist to review!</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div>
            <input
              type="text"
              value={songTitle}
              onChange={(e) => setSongTitle(e.target.value)}
              placeholder="Track title (e.g. Strobe)"
              required
              className="w-full bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <input
              type="text"
              value={songArtist}
              onChange={(e) => setSongArtist(e.target.value)}
              placeholder="Original Artist (e.g. deadmau5)"
              required
              className="w-full bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Spotify / SoundCloud link (optional)"
              className="w-full bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2 bg-surface-elevated hover:bg-surface-hover text-brand-300 font-semibold text-xs rounded-lg border border-brand-500/30 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {isSubmitting ? 'Submitting...' : 'Send Request'}
          </button>
        </form>
      )}
    </div>
  );
}
