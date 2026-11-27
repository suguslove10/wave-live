import { create } from 'zustand';

export interface CurrentBroadcast {
  id: string;
  title: string;
  streamPath: string;
  hlsUrl?: string | null;
  coverImage?: string | null;
  artist: {
    displayName: string;
    slug: string;
    avatar?: string | null;
  };
}

interface PlayerState {
  currentBroadcast: CurrentBroadcast | null;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  listenerCount: number;
  connectionStatus: 'idle' | 'loading' | 'connected' | 'buffering' | 'error' | 'offline';
  errorMessage: string | null;

  setBroadcast: (broadcast: CurrentBroadcast) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setConnectionStatus: (status: PlayerState['connectionStatus'], error?: string) => void;
  setListenerCount: (count: number) => void;
  stop: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentBroadcast: null,
  isPlaying: false,
  volume: 0.8,
  isMuted: false,
  listenerCount: 0,
  connectionStatus: 'idle',
  errorMessage: null,

  setBroadcast: (broadcast) => {
    set({
      currentBroadcast: broadcast,
      isPlaying: true,
      connectionStatus: 'loading',
      errorMessage: null,
    });
  },

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),

  setVolume: (volume) => set({ volume, isMuted: volume === 0 }),
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

  setConnectionStatus: (status, error) =>
    set({ connectionStatus: status, errorMessage: error || null }),

  setListenerCount: (count) => set({ listenerCount: count }),

  stop: () =>
    set({
      currentBroadcast: null,
      isPlaying: false,
      connectionStatus: 'idle',
      errorMessage: null,
    }),
}));
