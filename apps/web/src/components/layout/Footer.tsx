import React from 'react';
import Link from 'next/link';
import { Radio, Github, Twitter } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-surface-border bg-surface-base/60 text-sm text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-brand-500" />
          <span className="font-bold text-white tracking-tight">WaveLive</span>
          <span className="text-xs text-gray-500">— Real-time Live Audio Platform</span>
        </div>

        <div className="flex items-center gap-6 text-xs text-gray-400">
          <Link href="/live" className="hover:text-white transition-colors">
            Live Sets
          </Link>
          <Link href="/artists" className="hover:text-white transition-colors">
            Artists
          </Link>
          <Link href="/studio" className="hover:text-white transition-colors">
            Broadcast Studio
          </Link>
          <a
            href="http://localhost:4000/api/docs"
            target="_blank"
            rel="noreferrer"
            className="hover:text-white transition-colors"
          >
            API Swagger
          </a>
        </div>

        <div className="flex items-center gap-4 text-gray-400">
          <span className="text-xs text-gray-500">© 2026 WaveLive</span>
        </div>
      </div>
    </footer>
  );
}
