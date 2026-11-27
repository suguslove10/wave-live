import { PrismaClient, UserRole, AccountStatus, BroadcastStatus, SongRequestStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Seeding WaveLive Database ---');

  // Clear existing data in dev
  await prisma.moderationReport.deleteMany();
  await prisma.songRequest.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.listenerSession.deleteMany();
  await prisma.broadcastAnalytics.deleteMany();
  await prisma.broadcast.deleteMany();
  await prisma.streamCredential.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.artistProfile.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  const saltRounds = 10;
  const adminPassword = await bcrypt.hash('Admin123!@#', saltRounds);
  const artistPassword = await bcrypt.hash('Artist123!@#', saltRounds);
  const listenerPassword = await bcrypt.hash('User123!@#', saltRounds);

  // 1. Admin Account
  const admin = await prisma.user.create({
    data: {
      email: 'admin@wavelive.dev',
      username: 'admin',
      displayName: 'WaveLive Admin',
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
      status: AccountStatus.ACTIVE,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    },
  });
  console.log('Created Admin:', admin.email);

  // 2. Main Artist Account
  const artistUser = await prisma.user.create({
    data: {
      email: 'artist@wavelive.dev',
      username: 'djwavelive',
      displayName: 'DJ WaveLive',
      passwordHash: artistPassword,
      role: UserRole.ARTIST,
      status: AccountStatus.ACTIVE,
      avatar: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=150',
    },
  });

  const artistProfile = await prisma.artistProfile.create({
    data: {
      userId: artistUser.id,
      slug: 'dj-wavelive',
      displayName: 'DJ WaveLive',
      bio: 'Resident DJ at WaveLive. Deep House, Melodic Techno & Late-night Ambient grooves.',
      avatar: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=150',
      coverImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200',
      genres: ['House', 'Techno', 'Electronic'],
      socialLinks: {
        soundcloud: 'https://soundcloud.com',
        instagram: 'https://instagram.com',
      },
      followerCount: 142,
    },
  });

  // Pre-seed a known stream key for the development artist
  // Key: live_key_dev_artist123 -> hashed
  const streamKeyRaw = 'live_key_dev_artist123';
  const streamKeyHash = await bcrypt.hash(streamKeyRaw, 10);
  await prisma.streamCredential.create({
    data: {
      artistProfileId: artistProfile.id,
      streamPath: 'dj-wavelive',
      streamKeyHash,
      isActive: true,
    },
  });

  // 3. Additional Artists
  const djLunaUser = await prisma.user.create({
    data: {
      email: 'luna@wavelive.dev',
      username: 'djluna',
      displayName: 'Luna Ray',
      passwordHash: artistPassword,
      role: UserRole.ARTIST,
      status: AccountStatus.ACTIVE,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    },
  });

  const lunaProfile = await prisma.artistProfile.create({
    data: {
      userId: djLunaUser.id,
      slug: 'luna-ray',
      displayName: 'Luna Ray',
      bio: 'Electronic & Drum & Bass live performer. Synth enthusiast.',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      coverImage: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200',
      genres: ['Drum & Bass', 'Electronic'],
      socialLinks: { twitter: 'https://x.com' },
      followerCount: 89,
    },
  });

  const djKairoUser = await prisma.user.create({
    data: {
      email: 'kairo@wavelive.dev',
      username: 'kairo',
      displayName: 'Kairo Beats',
      passwordHash: artistPassword,
      role: UserRole.ARTIST,
      status: AccountStatus.ACTIVE,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
  });

  await prisma.artistProfile.create({
    data: {
      userId: djKairoUser.id,
      slug: 'kairo-beats',
      displayName: 'Kairo Beats',
      bio: 'Lo-Fi Chillhop & Instrumental Hip Hop beats to study/relax to.',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      coverImage: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200',
      genres: ['Lo-Fi', 'Hip Hop'],
      socialLinks: {},
      followerCount: 230,
    },
  });

  // 4. Listener Account
  const listener = await prisma.user.create({
    data: {
      email: 'user@wavelive.dev',
      username: 'listener1',
      displayName: 'Alex Rivers',
      passwordHash: listenerPassword,
      role: UserRole.LISTENER,
      status: AccountStatus.ACTIVE,
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    },
  });
  console.log('Created Listener:', listener.email);

  // 5. Follow relationship
  await prisma.follow.create({
    data: {
      followerId: listener.id,
      artistProfileId: artistProfile.id,
    },
  });

  // 6. Sample Historical Broadcasts (ENDED)
  const pastBroadcast = await prisma.broadcast.create({
    data: {
      title: 'Midnight Sunset Sessions #42',
      description: 'Progressive house and deep techno journey recorded live.',
      genre: 'House',
      coverImage: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800',
      status: BroadcastStatus.ENDED,
      streamPath: 'dj-wavelive',
      artistProfileId: artistProfile.id,
      startedAt: new Date(Date.now() - 3600000 * 24),
      endedAt: new Date(Date.now() - 3600000 * 22),
      listenerCount: 0,
      peakListenerCount: 84,
    },
  });

  await prisma.broadcastAnalytics.create({
    data: {
      broadcastId: pastBroadcast.id,
      totalListeners: 156,
      peakConcurrent: 84,
      totalDuration: 7200,
      totalMessages: 312,
      totalSongRequests: 18,
      avgListenerDuration: 1840,
    },
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
