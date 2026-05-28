"use client";

import { X, Copy, UserPlus, ShieldCheck, Check, Search, Mail, Loader2 } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { authenticatedFetch } from "@/lib/api";

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  meetingLink: string;
  guestLink: string | null;
  onGenerateGuestLink: () => void;
  userEmail: string;
  meetingId: string;
}

export default function InviteModal({
  isOpen,
  onClose,
  meetingLink,
  guestLink,
  onGenerateGuestLink,
  userEmail,
  meetingId
}: InviteModalProps) {
  const [view, setView] = useState<'main' | 'search' | 'external'>('main');
  const [copiedMeeting, setCopiedMeeting] = useState(false);
  const [copiedGuest, setCopiedGuest] = useState(false);

  // External Invite state
  const [externalEmail, setExternalEmail] = useState('');
  const [isInvitingExternal, setIsInvitingExternal] = useState(false);
  const [expiryMinutes, setExpiryMinutes] = useState(1440);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [invitingIds, setInvitingIds] = useState<Set<number>>(new Set());
  const [invitedIds, setInvitedIds] = useState<Set<number>>(new Set());

  // Fetch members when entering search view
  useEffect(() => {
    if (view === 'search' && members.length === 0) {
      const fetchMembers = async () => {
        setIsLoadingMembers(true);
        try {
          const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users?limit=100`);
          if (!res) return;
          const data = await res.json();
          if (data.success && Array.isArray(data.data?.members)) {
            // Filter out self
            setMembers(data.data.members.filter((m: any) => m && m.email !== userEmail));
          }
        } catch (err) {
          console.error('Failed to fetch members:', err);
        } finally {
          setIsLoadingMembers(false);
        }
      };
      fetchMembers();
    }
  }, [view, members.length, userEmail]);

  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members;
    const q = searchQuery.toLowerCase();
    return members.filter(m =>
      (m?.name || '').toLowerCase().includes(q) ||
      (m?.email || '').toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, type: 'meeting' | 'guest') => {
    navigator.clipboard.writeText(text);
    if (type === 'meeting') {
      setCopiedMeeting(true);
      setTimeout(() => setCopiedMeeting(false), 2000);
    } else {
      setCopiedGuest(true);
      setTimeout(() => setCopiedGuest(false), 2000);
    }
    toast.success(`${type === 'meeting' ? 'Meeting' : 'Guest'} link copied to clipboard`);
  };

  const handleInvite = async (userId: number) => {
    setInvitingIds(prev => new Set(prev).add(userId));
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/invite`, {
        method: 'POST',
        body: JSON.stringify({ user_ids: [userId] })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setInvitedIds(prev => new Set(prev).add(userId));
        toast.success('Invitation sent');
      } else {
        toast.error(data.message || 'Failed to send invitation');
      }
    } catch (err) {
      toast.error('Network error while inviting');
    } finally {
      setInvitingIds(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const handleExternalInvite = async () => {
    if (!externalEmail.trim() || !externalEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    
    setIsInvitingExternal(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/invite-guest-email`, {
        method: 'POST',
        body: JSON.stringify({ 
          email: externalEmail.trim(),
          expires_in_minutes: Number(expiryMinutes)
        })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success(`Invite sent to ${externalEmail}!`);
        setExternalEmail('');
        setView('main');
      } else {
        toast.error(data.error || data.message || 'Failed to send invite');
      }
    } catch (err) {
      toast.error('Network error while inviting external guest');
    } finally {
      setIsInvitingExternal(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
      <div className="bg-white rounded-[16px] w-full max-w-[420px] shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh] h-fit md:min-h-[480px]">

        {/* Header */}
        <div className="p-6 pb-2 flex justify-between items-start shrink-0">
          <div className="flex items-center gap-3">
            {view !== 'main' && (
              <button
                onClick={() => setView('main')}
                className="p-1.5 rounded-full hover:bg-slate-100 transition-all -ml-1.5"
              >
                <X className="w-5 h-5 text-slate-500 rotate-45" />
              </button>
            )}
            <h2 className="text-[20px] font-google text-[#202124] leading-tight">
              {view === 'main' ? "Your meeting's ready" : view === 'search' ? "Invite people" : "Invite External Guest"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-[#5f6368] hover:bg-[#f1f3f4] transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {view === 'main' ? (
          <div className="p-6 pt-2 space-y-6 flex-1 overflow-y-auto">
            {/* Add Others Button */}
            <div className="flex gap-2">
              <button
                onClick={() => setView('search')}
                className="flex items-center gap-2 bg-[#1a73e8] hover:bg-[#1765cc] text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                Add others
              </button>
              <button
                onClick={() => setView('external')}
                className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-sm"
              >
                <Mail className="w-4 h-4" />
                Invite via Email
              </button>
            </div>

            {/* Description */}
            <p className="text-[14px] text-[#3c4043] leading-relaxed">
              Or share this meeting link with others that you want in the meeting
            </p>

            {/* Meeting Link Box */}
            <div className="group relative flex items-center bg-[#f1f3f4] rounded-lg p-3 px-4 pr-12">
              <span className="text-[14px] text-[#202124] truncate font-medium">
                {meetingLink}
              </span>
              <button
                onClick={() => copyToClipboard(meetingLink, 'meeting')}
                className="absolute right-2 p-2 rounded-full hover:bg-[#e8eaed] text-[#5f6368] transition-all"
                title="Copy meeting link"
              >
                {copiedMeeting ? <Check className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>

            {/* Guest Link Section */}
            <div className="pt-2 border-t border-[#f1f3f4]">
              {guestLink ? (
                <div className="space-y-3">
                  <p className="text-[12px] font-bold text-[#5f6368] uppercase tracking-wider">Secure Guest Access</p>
                  <div className="group relative flex items-center bg-[#e8f0fe] rounded-lg p-3 px-4 pr-12 border border-[#d2e3fc]">
                    <span className="text-[13px] text-[#1967d2] truncate font-medium">
                      {guestLink}
                    </span>
                    <button
                      onClick={() => copyToClipboard(guestLink, 'guest')}
                      className="absolute right-2 p-2 rounded-full hover:bg-[#d2e3fc] text-[#1967d2] transition-all"
                      title="Copy guest link"
                    >
                      {copiedGuest ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={onGenerateGuestLink}
                  className="text-[14px] text-[#1a73e8] font-medium hover:underline flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Generate secure guest link
                </button>
              )}
            </div>

            {/* Footer */}
            <div className="pt-2">
              <p className="text-[12px] text-[#70757a]">
                Joined as <span className="font-medium">{userEmail}</span>
              </p>
            </div>
          </div>
        ) : view === 'external' ? (
          <div className="p-6 pt-2 flex flex-col flex-1 h-full">
            <p className="text-[14px] text-[#3c4043] leading-relaxed mb-4">
              Send an automated email with a secure guest link to someone outside your organization.
            </p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 block">External Email Address</label>
                <input
                  type="email"
                  autoFocus
                  placeholder="e.g. guest@gmail.com"
                  value={externalEmail}
                  onChange={(e) => setExternalEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-100 border border-transparent focus:border-blue-500 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 block">Link Expiry</label>
                <div className="relative">
                  <select
                    value={expiryMinutes}
                    onChange={(e) => setExpiryMinutes(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-slate-100 border border-transparent focus:border-blue-500 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 transition-all outline-none cursor-pointer appearance-none pr-10"
                  >
                    <option value={2}>2 Minutes (Testing)</option>
                    <option value={3}>3 Minutes (Testing)</option>
                    <option value={5}>5 Minutes (Testing)</option>
                    <option value={30}>30 Minutes</option>
                    <option value={60}>1 Hour</option>
                    <option value={1440}>24 Hours (1 Day)</option>
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 text-xs font-bold">
                    ▼
                  </div>
                </div>
              </div>
              <button
                onClick={handleExternalInvite}
                disabled={isInvitingExternal || !externalEmail.trim()}
                className="w-full bg-[#1a73e8] hover:bg-[#1765cc] disabled:opacity-50 text-white px-5 py-3 rounded-xl text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2"
              >
                {isInvitingExternal ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                Send Invite Email
              </button>
            </div>
          </div>
        ) : (
          <div className="p-0 flex flex-col flex-1 overflow-hidden">
            {/* Search Box */}
            <div className="px-6 py-2 pb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search by name or email"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                />
              </div>
            </div>

            {/* Members List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar px-2 pb-6">
              {isLoadingMembers ? (
                <div className="flex flex-col items-center justify-center h-40 opacity-40">
                  <Loader2 className="w-8 h-8 animate-spin mb-2" />
                  <p className="text-xs font-medium uppercase tracking-widest">Finding members...</p>
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 opacity-40">
                  <Search className="w-8 h-8 mb-2" />
                  <p className="text-xs font-medium uppercase tracking-widest">No members found</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 p-3 px-4 rounded-xl hover:bg-slate-50 transition-all group"
                    >
                      <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border border-slate-200">
                        {m.avatar_url ? (
                          <img src={m.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-sm font-bold text-slate-500">{m.name.charAt(0)}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{m.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{m.email}</p>
                      </div>
                      <button
                        onClick={() => handleInvite(m.id)}
                        disabled={invitingIds.has(m.id) || invitedIds.has(m.id)}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${invitedIds.has(m.id)
                            ? 'bg-green-100 text-green-700 cursor-default'
                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow disabled:opacity-50'
                          }`}
                      >
                        {invitingIds.has(m.id) ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : invitedIds.has(m.id) ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Mail className="w-3 h-3" />
                        )}
                        {invitedIds.has(m.id) ? 'Invited' : 'Invite'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
