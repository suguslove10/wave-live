// ============================================
// WaveLive Shared Types & Constants
// ============================================

// --- User Roles ---
export enum UserRole {
  LISTENER = 'LISTENER',
  ARTIST = 'ARTIST',
  ADMIN = 'ADMIN',
}

// --- Account Status ---
export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED',
  SUSPENDED = 'SUSPENDED',
}

// --- Broadcast Status ---
export enum BroadcastStatus {
  CREATED = 'CREATED',
  READY = 'READY',
  LIVE = 'LIVE',
  ENDED = 'ENDED',
}

// --- Song Request Status ---
export enum SongRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PLAYED = 'PLAYED',
}

// --- Report Status ---
export enum ReportStatus {
  PENDING = 'PENDING',
  REVIEWED = 'REVIEWED',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

// --- Genres ---
export const GENRES = [
  'Electronic',
  'House',
  'Techno',
  'Trance',
  'Drum & Bass',
  'Dubstep',
  'Hip Hop',
  'R&B',
  'Jazz',
  'Rock',
  'Pop',
  'Classical',
  'Latin',
  'Reggae',
  'Ambient',
  'Lo-Fi',
  'Indie',
  'Metal',
  'Country',
  'World',
  'Other',
] as const;

export type Genre = (typeof GENRES)[number];

// --- Socket Events ---
export const SOCKET_EVENTS = {
  // Connection
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',

  // Chat
  CHAT_JOIN: 'chat:join',
  CHAT_LEAVE: 'chat:leave',
  CHAT_MESSAGE: 'chat:message',
  CHAT_NEW_MESSAGE: 'chat:new_message',
  CHAT_DELETE: 'chat:delete',
  CHAT_MESSAGE_DELETED: 'chat:message_deleted',
  CHAT_USER_MUTED: 'chat:user_muted',
  CHAT_ERROR: 'chat:error',

  // Presence
  PRESENCE_JOIN: 'presence:join',
  PRESENCE_LEAVE: 'presence:leave',
  PRESENCE_COUNT: 'presence:count',
  PRESENCE_HEARTBEAT: 'presence:heartbeat',

  // Broadcast
  BROADCAST_STATUS: 'broadcast:status',
  BROADCAST_STARTED: 'broadcast:started',
  BROADCAST_ENDED: 'broadcast:ended',

  // Song Requests
  SONG_REQUEST_NEW: 'song_request:new',
  SONG_REQUEST_UPDATE: 'song_request:update',
} as const;

// --- API Response ---
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

// --- Pagination ---
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// --- User Types ---
export interface UserPublic {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  status: AccountStatus;
  avatar?: string | null;
  createdAt: string;
}

// --- Artist Profile Types ---
export interface ArtistProfilePublic {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  bio?: string | null;
  avatar?: string | null;
  coverImage?: string | null;
  genres: string[];
  socialLinks: Record<string, string>;
  followerCount: number;
  user?: UserPublic;
}

// --- Broadcast Types ---
export interface BroadcastPublic {
  id: string;
  title: string;
  description?: string | null;
  genre?: string | null;
  coverImage?: string | null;
  status: BroadcastStatus;
  listenerCount: number;
  peakListenerCount: number;
  startedAt?: string | null;
  endedAt?: string | null;
  createdAt: string;
  artistProfile?: ArtistProfilePublic;
  hlsUrl?: string | null;
}

// --- Chat Message Types ---
export interface ChatMessagePublic {
  id: string;
  content: string;
  userId: string;
  broadcastId: string;
  user?: {
    username: string;
    displayName: string;
    avatar?: string | null;
    role: UserRole;
  };
  createdAt: string;
}

// --- Song Request Types ---
export interface SongRequestPublic {
  id: string;
  songTitle: string;
  songArtist: string;
  link?: string | null;
  status: SongRequestStatus;
  userId: string;
  broadcastId: string;
  user?: {
    username: string;
    displayName: string;
  };
  createdAt: string;
}

// --- Stream Credentials ---
export interface StreamCredentialInfo {
  streamKey?: string; // Only shown on creation/rotation
  rtmpUrl: string;
  streamPath: string;
  createdAt: string;
  isActive: boolean;
}

// --- Health Check ---
export interface HealthCheck {
  status: 'ok' | 'degraded' | 'down';
  timestamp: string;
  services: {
    database: 'ok' | 'down';
    redis: 'ok' | 'down';
    mediamtx: 'ok' | 'down';
  };
  uptime: number;
}
