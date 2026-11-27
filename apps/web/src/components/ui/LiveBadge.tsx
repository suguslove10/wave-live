import React from 'react';

export function LiveBadge({ isPulse = true }: { isPulse?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/30">
      <span className="relative flex h-2 w-2">
        {isPulse && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
        )}
        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
      </span>
      Live
    </span>
  );
}
