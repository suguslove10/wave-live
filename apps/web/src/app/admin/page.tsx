'use client';

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  Shield,
  Users,
  Radio,
  Activity,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Database,
  Cpu,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => api.get<any>('/admin/dashboard'),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => api.get<any>('/admin/users?limit=10'),
  });

  const { data: healthData } = useQuery({
    queryKey: ['admin-health'],
    queryFn: () => api.get<any>('/health/ready'),
    refetchInterval: 10000,
  });

  const toggleUserStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/users/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User status updated');
    },
  });

  const stats = dashboardData?.stats || {
    totalUsers: 0,
    totalArtists: 0,
    liveBroadcasts: 0,
    totalBroadcasts: 0,
    activeListeners: 0,
    pendingReports: 0,
  };

  const usersList = usersData?.users || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3 bg-surface-card p-6 rounded-2xl border border-surface-border">
        <div className="w-12 h-12 rounded-xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
          <Shield className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Platform Administration</h1>
          <p className="text-xs text-gray-400">System health, user governance, live broadcast monitoring.</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-surface-card border border-surface-border">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Total Accounts</span>
            <Users className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{stats.totalUsers}</div>
        </div>

        <div className="p-5 rounded-2xl bg-surface-card border border-surface-border">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Broadcasters</span>
            <Radio className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{stats.totalArtists}</div>
        </div>

        <div className="p-5 rounded-2xl bg-surface-card border border-surface-border">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Live Streams</span>
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
          </div>
          <div className="text-2xl font-extrabold text-red-400">{stats.liveBroadcasts}</div>
        </div>

        <div className="p-5 rounded-2xl bg-surface-card border border-surface-border">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Active Listeners</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">{stats.activeListeners}</div>
        </div>
      </div>

      {/* Infrastructure System Health */}
      <div className="bg-surface-card rounded-2xl border border-surface-border p-6 space-y-4">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-brand-400" />
          Infrastructure Health Checks
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border flex items-center justify-between">
            <div>
              <div className="font-bold text-sm text-white">PostgreSQL</div>
              <div className="text-xs text-gray-500">Relational DB & Migrations</div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                healthData?.services?.database === 'ok'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-red-500/20 text-red-400'
              }`}
            >
              {healthData?.services?.database || 'checking'}
            </span>
          </div>

          <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border flex items-center justify-between">
            <div>
              <div className="font-bold text-sm text-white">Redis Cache</div>
              <div className="text-xs text-gray-500">Presence & Socket Adapter</div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                healthData?.services?.redis === 'ok'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-red-500/20 text-red-400'
              }`}
            >
              {healthData?.services?.redis || 'checking'}
            </span>
          </div>

          <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border flex items-center justify-between">
            <div>
              <div className="font-bold text-sm text-white">MediaMTX Server</div>
              <div className="text-xs text-gray-500">RTMP / HLS Pipeline</div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                healthData?.services?.mediamtx === 'ok'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-yellow-500/20 text-yellow-400'
              }`}
            >
              {healthData?.services?.mediamtx || 'ready'}
            </span>
          </div>
        </div>
      </div>

      {/* User Governance Table */}
      <div className="bg-surface-card rounded-2xl border border-surface-border p-6 space-y-4">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-brand-400" />
          Recent User Registrations & Governance
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-surface-border text-gray-400">
                <th className="pb-3 font-semibold">User</th>
                <th className="pb-3 font-semibold">Email</th>
                <th className="pb-3 font-semibold">Role</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {usersList.map((u: any) => (
                <tr key={u.id} className="text-gray-300">
                  <td className="py-3 font-bold text-white">
                    {u.displayName}{' '}
                    <span className="font-normal text-gray-500 text-[11px]">@{u.username}</span>
                  </td>
                  <td className="py-3 text-gray-400">{u.email}</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-surface-elevated border border-surface-border text-gray-300">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.status === 'ACTIVE'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    {u.status === 'ACTIVE' ? (
                      <button
                        onClick={() =>
                          toggleUserStatusMutation.mutate({ id: u.id, status: 'DISABLED' })
                        }
                        className="px-2.5 py-1 rounded bg-red-600/20 text-red-400 hover:bg-red-600/30 text-[11px] font-semibold transition-colors"
                      >
                        Disable
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          toggleUserStatusMutation.mutate({ id: u.id, status: 'ACTIVE' })
                        }
                        className="px-2.5 py-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 text-[11px] font-semibold transition-colors"
                      >
                        Enable
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
