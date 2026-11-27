'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Radio, Lock, Mail, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res: any = await api.post('/auth/login', { email, password });
      login(res.accessToken, res.user);
      toast.success(`Welcome back, ${res.user.displayName}!`);
      router.push(res.user.role === 'ARTIST' ? '/studio' : '/');
    } catch (err: any) {
      toast.error(err.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  const fillQuickDev = (role: 'admin' | 'artist' | 'listener') => {
    if (role === 'admin') {
      setEmail('admin@wavelive.dev');
      setPassword('Admin123!@#');
    } else if (role === 'artist') {
      setEmail('artist@wavelive.dev');
      setPassword('Artist123!@#');
    } else {
      setEmail('user@wavelive.dev');
      setPassword('User123!@#');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-surface-card rounded-2xl border border-surface-border p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-accent text-white shadow-lg mb-3">
            <Radio className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Log in to WaveLive</h1>
          <p className="text-xs text-gray-400 mt-1">Access your broadcast studio, stream chat, and favorites.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full bg-surface-elevated border border-surface-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-surface-elevated border border-surface-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Development Quick Accounts */}
        <div className="mt-6 pt-6 border-t border-surface-border">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider text-center mb-2">
            Quick Dev Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillQuickDev('admin')}
              className="py-1.5 px-2 bg-surface-elevated hover:bg-surface-hover rounded-lg text-[11px] font-medium text-purple-300 border border-purple-500/30"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => fillQuickDev('artist')}
              className="py-1.5 px-2 bg-surface-elevated hover:bg-surface-hover rounded-lg text-[11px] font-medium text-brand-300 border border-brand-500/30"
            >
              Artist / DJ
            </button>
            <button
              type="button"
              onClick={() => fillQuickDev('listener')}
              className="py-1.5 px-2 bg-surface-elevated hover:bg-surface-hover rounded-lg text-[11px] font-medium text-emerald-300 border border-emerald-500/30"
            >
              Listener
            </button>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-gray-400">
          Don't have an account?{' '}
          <Link href="/register" className="text-brand-400 hover:underline font-semibold">
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
