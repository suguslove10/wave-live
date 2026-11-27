'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { User, Mail, Shield, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [isSaving, setIsSaving] = useState(false);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-gray-400">
        Please log in to manage your profile.
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.patch('/users/me', {
        displayName,
        avatar: avatar || undefined,
      });
      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-surface-card rounded-2xl border border-surface-border p-8 shadow-xl">
        <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">My Account Profile</h1>
        <p className="text-xs text-gray-400 mb-8">Manage your WaveLive user information and identity.</p>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="flex items-center gap-4 pb-6 border-b border-surface-border">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-surface-elevated border-2 border-surface-border flex items-center justify-center text-xl font-bold text-brand-300">
              {avatar ? (
                <img src={avatar} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                displayName[0] || 'U'
              )}
            </div>
            <div>
              <h3 className="font-bold text-white">{user.displayName}</h3>
              <p className="text-xs text-brand-400">@{user.username}</p>
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-surface-elevated border border-surface-border text-gray-300 mt-1">
                Role: {user.role}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-surface-elevated border border-surface-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Avatar Image URL</label>
            <input
              type="url"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full bg-surface-elevated border border-surface-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Email Address</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full bg-surface-base border border-surface-border rounded-xl px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
            <span className="text-[10px] text-gray-500 mt-1 block">Email cannot be changed directly.</span>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-brand-600/20 transition-all disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
