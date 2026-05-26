'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

const MeetingRoomClient = dynamic(() => import('./MeetingRoomClient'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen bg-[#050505] items-center justify-center flex-col gap-4">
      <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
      <p className="text-slate-400 text-sm font-mono tracking-widest uppercase">Joining Meeting...</p>
    </div>
  ),
});

export default function MeetingPageClient() {
  return <MeetingRoomClient />;
}
