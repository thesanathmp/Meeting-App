'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { authenticatedFetch } from '@/lib/api';
import { loadRazorpayScript } from '@/lib/payment';
import { toast } from 'sonner';
import { getFrontendOrigin } from '@/lib/url';
import {
  Users,
  Video,
  LayoutDashboard,
  Settings,
  Search,
  Bell,
  CreditCard,
  Building,
  MessageSquare,
  Film,
  Hash,
  Menu,
  X,
  LogOut,
  CheckCircle2,
  User,
  ShieldAlert,
  ArrowRight,
  ArrowUpRight,
  Phone,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Components
import { NavItem } from './components/Shared';
import OverviewTab from './components/OverviewTab';
import MembersTab from './components/MembersTab';
import HistoryTab from './components/HistoryTab';
import RecordingsTab from './components/RecordingsTab';
import BillingTab from './components/BillingTab';
import ChatTab from './components/ChatTab';
import ProfileTab from './components/ProfileTab';
import AuditTab from './components/AuditTab';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { usePresenceStore } from '@/store/presenceStore';
import { useNotificationStore } from '@/store/notificationStore';
import dynamic from 'next/dynamic';

const IncomingCallModal = dynamic(() => import('./components/IncomingCallModal'), { ssr: false });
const ActiveCallWidgetWrapper = dynamic(() => import('./components/ActiveCallWidget'), { ssr: false });
const OutgoingCallWidget = dynamic(() => import('./components/OutgoingCallWidget'), { ssr: false });

function DashboardContent() {
  const { user, isAuthenticated, logout, token, tenant: tenantInfo, setTenant } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isHydrated, setIsHydrated] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteData, setInviteData] = useState({ name: '', email_username: '', password: '', role: 'member' });
  const [isLoading, setIsLoading] = useState(false);
  const [membersTotal, setMembersTotal] = useState(0);
  const [membersPage, setMembersPage] = useState(1);
  const [isMembersLoading, setIsMembersLoading] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [isEditLoading, setIsEditLoading] = useState(false);

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [scheduleData, setScheduleData] = useState({ title: '', durationMinutes: 60, type: 'instant', startTime: '', participantIds: [] as number[] });
  const [isScheduleLoading, setIsScheduleLoading] = useState(false);
  const [createdMeetingId, setCreatedMeetingId] = useState('');
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [joinMeetingId, setJoinMeetingId] = useState('');

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ meetings: any[], members: any[], recordings: any[] } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // URL-synced tab state
  const validTabs = ['overview', 'members', 'history', 'recordings', 'billing', 'settings', 'chat', 'profile', 'audit'] as const;
  type TabType = typeof validTabs[number];
  const tabFromUrl = searchParams.get('tab') as TabType | null;
  const [activeTab, setActiveTabState] = useState<TabType>(
    tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : 'overview'
  );

  const setActiveTab = useCallback((tab: TabType) => {
    setActiveTabState(tab);
    const url = new URL(window.location.href);
    if (tab === 'overview') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', tab);
    }
    window.history.pushState({}, '', url.toString());
  }, []);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Chat State
  const [channels, setChannels] = useState<any[]>([]);
  const [activeChannel, setActiveChannel] = useState<any>(null);
  const [channelMessages, setChannelMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [isCreateChannelModalOpen, setIsCreateChannelModalOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);
  const [activeDM, setActiveDM] = useState<any>(null); // State for active Direct Message
  const [plans, setPlans] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [isEditMeetingModalOpen, setIsEditMeetingModalOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<any>(null);
  const [isDeleteMeetingLoading, setIsDeleteMeetingLoading] = useState<string | null>(null);
  const [meetingsTotal, setMeetingsTotal] = useState(0);
  const [meetingsPage, setMeetingsPage] = useState(1);
  const [isMeetingsLoading, setIsMeetingsLoading] = useState(false);
  const [currentPlanName, setCurrentPlanName] = useState('free'); // Default fallback

  // Recordings State
  const [recordings, setRecordings] = useState<any[]>([]);
  const [isRecordingsLoading, setIsRecordingsLoading] = useState(false);
  const [recordingsTotal, setRecordingsTotal] = useState(0);
  const [recordingsPage, setRecordingsPage] = useState(1);
  const [isDeletingRecording, setIsDeletingRecording] = useState<string | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<any>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isQuickCallModalOpen, setIsQuickCallModalOpen] = useState(false);
  const { statuses } = usePresenceStore();

  // Call States
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [activeCall, setActiveCall] = useState<any>(null);
  const [outgoingCall, setOutgoingCall] = useState<any>(null);

  const hasHydrated = useAuthStore(state => state.hasHydrated);

  // Initialize real-time notification socket
  const { fetchNotifications, fetchUnreadCount, notifications } = useNotificationStore();
  const { 
    clearUnread, 
    setUnread, 
    clearAllUnreads, 
    unreadDMs, 
    unreadChannels, 
    incrementChannelUnread, 
    clearChannelUnread 
  } = usePresenceStore();

  const socketRef = useNotificationSocket({
    onDirectMessage: (msg) => {
      if (activeTab === 'chat' && activeDM && (msg.sender_id === activeDM.id || msg.recipient_id === activeDM.id)) {
        setChannelMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        clearUnread(msg.sender_id);
      }
    },
    onChannelMessage: (msg) => {
      if (activeTab === 'chat' && activeChannel && msg.channel_id === activeChannel.id) {
        setChannelMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      } else {
        incrementChannelUnread(msg.channel_id);
      }
    },
    onIncomingCall: (data) => {
      if (!activeCall && !outgoingCall) setIncomingCall(data);
      else {
        socketRef?.current?.emit('decline-call', { caller_id: data.caller_id, recipient_id: user?.id });
      }
    },
    onCallAccepted: (data) => {
      if (outgoingCall) {
        setActiveCall({
          peer_id: outgoingCall.recipient_id,
          peer_name: outgoingCall.recipient_name,
          peer_avatar: outgoingCall.recipient_avatar,
          agora_channel: data.agora_channel,
          is_caller: true
        });
        setOutgoingCall(null);
      }
    },
    onCallDeclined: (data) => {
      setOutgoingCall(null);
      toast.error('Call was declined');
    },
    onCallCancelled: (data) => {
      if (incomingCall?.caller_id === data.caller_id) {
        setIncomingCall(null);
        toast.info('Missed call');
      }
    },
    onCallEnded: (data) => {
      setActiveCall(null);
      toast.info('Call ended');
    }
  });

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Sync tab state when browser back/forward is used
  useEffect(() => {
    const handlePopState = () => {
      const url = new URL(window.location.href);
      const tab = url.searchParams.get('tab') as TabType | null;
      setActiveTabState(tab && validTabs.includes(tab) ? tab : 'overview');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const allowedRoles = ['tenant_admin', 'host', 'member'];
    if (isHydrated && hasHydrated && (!isAuthenticated || !user?.role || !allowedRoles.includes(user.role))) {
      router.push('/');
    }
  }, [isAuthenticated, user, router, isHydrated, hasHydrated]);

  useEffect(() => {
    if (isHydrated && hasHydrated && isAuthenticated && token) {
      fetchPlans();
      fetchMeetings();
      fetchTenantInfo();
      fetchMembers();
    }
  }, [isHydrated, hasHydrated, isAuthenticated, token]);

  // Refresh data when switching tabs to ensure accuracy
  useEffect(() => {
    if (!isAuthenticated || !token) return;

    if (activeTab === 'history' || activeTab === 'overview') {
      fetchMeetings();
    } else if (activeTab === 'recordings') {
      fetchRecordings();
    } else if (activeTab === 'members') {
      fetchMembers();
    } else if (activeTab === 'chat') {
      fetchChannels();
    } else if (activeTab === 'billing') {
      fetchTenantInfo();
      fetchPlans();
    }
  }, [activeTab, isAuthenticated, token]);

  // Sync unread DM counts from notifications
  useEffect(() => {
    if (notifications.length > 0) {
      const counts: Record<number, number> = {};
      notifications.forEach(n => {
        if (!n.read_at && n.data?.event_type === 'direct_message' && n.data.sender_id) {
          const sid = n.data.sender_id;
          counts[sid] = (counts[sid] || 0) + 1;
        }
      });

      // Update store
      const { activeDMId } = usePresenceStore.getState();
      Object.entries(counts).forEach(([sid, count]) => {
        if (activeDMId === parseInt(sid) && typeof document !== 'undefined' && document.visibilityState === 'visible') {
           return;
        }
        setUnread(parseInt(sid), count);
      });
    }
  }, [notifications, setUnread]);

  // Global Search Debouncing
  useEffect(() => {
    console.log('[Search] Current Query:', searchQuery);
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length < 2) {
        console.log('[Search] Query too short, clearing results');
        setSearchResults(null);
        setShowSearchDropdown(false);
        return;
      }

      setIsSearching(true);
      setShowSearchDropdown(true);
      try {
        console.log('[Search] Triggering API call for:', searchQuery);
        const response = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/search?q=${encodeURIComponent(searchQuery.trim())}`);

        if (!response) {
          console.warn('[Search] API call returned no response (possibly missing token)');
          return;
        }

        console.log('[Search] API Status:', response.status);
        if (response.ok) {
          const data = await response.json();
          console.log('[Search] Results Data:', data);
          if (data.success) {
            setSearchResults(data.data);
          }
        } else {
          console.error('[Search] API error status:', response.status);
        }
      } catch (err) {
        console.error('[Search] Fetch failed:', err);
      } finally {
        setIsSearching(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchChannels = async () => {
    setIsChatLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setChannels(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch channels:', err);
    } finally {
      setIsChatLoading(false);
    }
  };

  const fetchChannelMessages = async (channelId: string) => {
    setIsMessagesLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels/${channelId}/messages?limit=50`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setChannelMessages(data.data.reverse());
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setIsMessagesLoading(false);
    }
  };

  const fetchDirectMessages = async (recipientId: number) => {
    setIsMessagesLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/direct/${recipientId}/messages?limit=50`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setChannelMessages(data.data.reverse());
      }
    } catch (err) {
      console.error('Failed to fetch direct messages:', err);
    } finally {
      setIsMessagesLoading(false);
    }
  };

  useEffect(() => {
    if (activeChannel) {
      setActiveDM(null); // Clear DM if channel is selected
      fetchChannelMessages(activeChannel.id);
      clearChannelUnread(activeChannel.id);
    }
  }, [activeChannel, clearChannelUnread]);

  useEffect(() => {
    if (activeDM) {
      setActiveChannel(null); // Clear channel if DM is selected
      fetchDirectMessages(activeDM.id);
      clearUnread(activeDM.id);
    }
  }, [activeDM, clearUnread]);

  useEffect(() => {
    if (activeTab === 'chat') {
      if (activeChannel) {
        clearChannelUnread(activeChannel.id);
      }
      if (activeDM) {
        clearUnread(activeDM.id);
      }
    }
  }, [activeTab, activeChannel, activeDM, clearChannelUnread, clearUnread]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || (!activeChannel && !activeDM)) return;

    const content = chatInput;
    setChatInput('');

    try {
      if (activeChannel) {
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/messages`, {
          method: 'POST',
          body: JSON.stringify({
            channel_id: activeChannel.id,
            content,
            type: 'text'
          })
        });
        if (res?.ok) {
          fetchChannelMessages(activeChannel.id);
        }
      } else if (activeDM) {
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/direct`, {
          method: 'POST',
          body: JSON.stringify({
            recipient_id: activeDM.id,
            content,
            type: 'text'
          })
        });
        if (res?.ok) {
          fetchDirectMessages(activeDM.id);
        }
      }
    } catch (err) {
      toast.error('Failed to send message');
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;

    setIsCreatingChannel(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/channels`, {
        method: 'POST',
        body: JSON.stringify({
          name: newChannelName,
          type: 'tenant_wide'
        })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        toast.success(`Channel #${newChannelName} created!`);
        setIsCreateChannelModalOpen(false);
        setNewChannelName('');
        fetchChannels();
      } else {
        toast.error(data.message || 'Failed to create channel');
      }
    } catch (err) {
      toast.error('API Error during channel creation');
    } finally {
      setIsCreatingChannel(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plans`);
      const data = await res.json();
      if (data.success) {
        setPlans(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch plans:', err);
    }
  };

  const fetchMembers = async (page = 1) => {
    setIsMembersLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users?page=${page}&limit=10`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setMembers(data.data.members);
        setMembersTotal(data.data.total);
        setMembersPage(data.data.page);
      }
    } catch (err) {
      console.error('Failed to fetch members:', err);
    } finally {
      setIsMembersLoading(false);
    }
  };

  const fetchTenantInfo = async () => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants/me`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setTenant(data.data);
        setCurrentPlanName(data.data.plan_name?.toLowerCase() || 'free');
      }
    } catch (err) {
      console.error('Failed to fetch tenant info:', err);
    }
  };

  const handleUpgrade = async (planId: number) => {
    const currentPlan = plans.find(p => p.id === tenantInfo?.plan_id);
    const targetPlan = plans.find(p => p.id === planId);
    
    const isDowngrade = currentPlan && targetPlan && Number(targetPlan.monthly_price || 0) < Number(currentPlan.monthly_price || 0);

    let confirmMsg = 'Are you sure you want to change your subscription plan?';
    if (isDowngrade) {
      confirmMsg = `⚠️ DOWNGRADE SUBSCRIPTION NOTICE:\n\nYou are choosing to downgrade your plan to the "${targetPlan.display_name}" tier.\n\nIn accordance with standard subscription billing rules:\n- Your downgrade will take effect at the end of your current 30-day billing cycle.\n- Premium tier limits remain active for the remainder of your paid cycle.\n- No prorated refunds are issued for the current period.\n\nDo you want to confirm and schedule this plan change?`;
    } else if (currentPlan && targetPlan) {
      confirmMsg = `Confirm Subscription Upgrade:\n\nYou are upgrading from "${currentPlan.display_name}" to "${targetPlan.display_name}".\n\n- New capacity and parallel meeting room limits will be active immediately upon payment confirmation.\n- Subscription plan edits are locked to once per billing cycle (30 days).\n\nDo you want to proceed to checkout?`;
    }

    if (!confirm(confirmMsg)) return;

    setIsUpgrading(true);

    try {
      // 1. Load Razorpay Script
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded) {
        toast.error('Failed to load Razorpay payment gateway. Please check your internet connection.');
        setIsUpgrading(false);
        return;
      }

      // 2. Create order in the backend
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/create-order`, {
        method: 'POST',
        body: JSON.stringify({ plan_id: planId })
      });

      if (!res) return;
      const data = await res.json();

      if (!data.success) {
        toast.error(data.message || 'Failed to create payment order');
        setIsUpgrading(false);
        return;
      }

      // 3a. Handle direct upgrade if plan is free ($0)
      if (data.directUpgrade) {
        const verifyRes = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/verify-payment`, {
          method: 'POST',
          body: JSON.stringify({ plan_id: planId })
        });
        const verifyData = await verifyRes?.json();
        if (verifyData?.success) {
          toast.success('Subscription updated successfully!');
          fetchTenantInfo();
        } else {
          toast.error(verifyData?.message || 'Direct upgrade failed');
        }
        setIsUpgrading(false);
        return;
      }

      // 3b. Handle Sandbox simulated payment
      if (data.sandbox) {
        toast.info('Sandbox Mode: Simulating payment transaction...');
        setTimeout(async () => {
          try {
            const mockPaymentId = `pay_mock_${Math.random().toString(36).substring(2, 11)}`;
            const verifyRes = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/verify-payment`, {
              method: 'POST',
              body: JSON.stringify({
                plan_id: planId,
                razorpay_payment_id: mockPaymentId,
                razorpay_order_id: data.order_id,
                razorpay_signature: 'sandbox_mock_signature'
              })
            });
            const verifyData = await verifyRes?.json();
            if (verifyData?.success) {
              toast.success('Sandbox upgrade completed successfully!');
              fetchTenantInfo();
            } else {
              toast.error(verifyData?.message || 'Sandbox verification failed');
            }
          } catch (err) {
            toast.error('Sandbox payment verification failed');
          } finally {
            setIsUpgrading(false);
          }
        }, 1500);
        return;
      }

      // 3c. Open Real Razorpay Checkout Modal
      const options = {
        key: data.key_id,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: data.company_name || 'Meeting App',
        description: `Upgrade to ${data.plan_name} Plan`,
        order_id: data.order_id,
        handler: async function (response: any) {
          try {
            setIsUpgrading(true);
            const verifyRes = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/verify-payment`, {
              method: 'POST',
              body: JSON.stringify({
                plan_id: planId,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            
            const verifyData = await verifyRes?.json();
            if (verifyData?.success) {
              toast.success('Workspace upgraded successfully! Welcome to your new tier.');
              fetchTenantInfo();
            } else {
              toast.error(verifyData?.message || 'Payment signature verification failed');
            }
          } catch (err) {
            toast.error('Error verifying payment transaction');
          } finally {
            setIsUpgrading(false);
          }
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#4f46e5'
        },
        modal: {
          ondismiss: function () {
            setIsUpgrading(false);
            toast.warning('Payment process cancelled.');
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();

    } catch (err) {
      toast.error('An unexpected network error occurred.');
      setIsUpgrading(false);
    }
  };

  const fetchMeetings = async (page = 1) => {
    setIsMeetingsLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings?page=${page}&limit=10`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setMeetings(data.data.meetings);
        setMeetingsTotal(data.data.total);
        setMeetingsPage(data.data.page);
      }
    } catch (err) {
      console.error('Failed to fetch meetings:', err);
    } finally {
      setIsMeetingsLoading(false);
    }
  };

  const fetchRecordings = async (page = 1) => {
    setIsRecordingsLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/recordings?page=${page}&limit=10`);
      if (!res) return;
      const data = await res.json();
      if (data.success) {
        setRecordings(data.data.recordings);
        setRecordingsTotal(data.data.total);
        setRecordingsPage(data.data.page);
      }
    } catch (err) {
      console.error('Failed to fetch recordings:', err);
    } finally {
      setIsRecordingsLoading(false);
    }
  };

  const handleDeleteRecording = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this recording?')) return;
    setIsDeletingRecording(id);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/recordings/${id}`, {
        method: 'DELETE'
      });
      if (res?.ok) {
        setRecordings(prev => prev.filter(r => r.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete recording:', err);
    } finally {
      setIsDeletingRecording(null);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '—';
    const mb = bytes / (1024 * 1024);
    return mb > 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(1)} MB`;
  };

  const formatDuration = (seconds: number) => {
    if (!seconds) return '—';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const handleDeleteMeeting = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this meeting and all its records?')) return;
    setIsDeleteMeetingLoading(id);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${id}`, {
        method: 'DELETE'
      });
      if (res?.ok) {
        setMeetings(prev => prev.filter(m => m.id !== id));
        toast.success('Meeting deleted successfully');
      } else {
        toast.error('Failed to delete meeting');
      }
    } catch (err) {
      toast.error('Error deleting meeting');
      console.error('Failed to delete meeting:', err);
    } finally {
      setIsDeleteMeetingLoading(null);
    }
  };

  const handleGenerateGuestLink = async (meetingId: string) => {
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${meetingId}/guest-link`, {
        method: 'POST',
        body: JSON.stringify({ expires_in_hours: 24 })
      });
      if (!res) return;
      const data = await res.json();
      if (data.success && data.data.token) {
        const link = `${window.location.origin}/sign-in?guest_token=${data.data.token}`;
        navigator.clipboard.writeText(link);
        toast.success('Guest link generated and copied to clipboard!');
      } else {
        toast.error(data.message || 'Failed to generate guest link');
      }
    } catch (err) {
      toast.error('Network error while generating link');
    }
  };

  const handleUpdateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeeting) return;
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings/${editingMeeting.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editingMeeting.title,
          description: editingMeeting.description
        })
      });
      if (res?.ok) {
        toast.success('Meeting updated successfully!');
        setIsEditMeetingModalOpen(false);
        fetchMeetings();
      } else {
        toast.error('Failed to update meeting');
      }
    } catch (err) {
      toast.error('Network error while updating meeting');
      console.error('Failed to update meeting:', err);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users`, {
        method: 'POST',
        body: JSON.stringify(inviteData),
      });
      if (!res) return;

      const data = await res.json();
      if (data.success) {
        toast.success('Member added successfully!');
        setInviteData({ name: '', email_username: '', password: '', role: 'member' });
        fetchMembers(); // refresh
        setTimeout(() => setIsInviteModalOpen(false), 2000);
      } else {
        toast.error(data.message || 'Failed to add member');
      }
    } catch (err) {
      toast.error('Failed to connect to API');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users/${id}`, {
        method: 'DELETE',
      });
      if (!res) return;

      const data = await res.json();
      if (data.success) {
        fetchMembers();
      } else {
        alert(data.message || 'Failed to delete user');
      }
    } catch (e) {
      alert('Error deleting user');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editData) return;
    setIsEditLoading(true);
    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/users/${editData.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editData.name, role: editData.role })
      });
      if (!res) return;

      const data = await res.json();
      if (data.success) {
        setIsEditModalOpen(false);
        fetchMembers();
      } else {
        alert(data.message || 'Failed to update member');
      }
    } catch (err) {
      alert('Failed to connect to API');
    } finally {
      setIsEditLoading(false);
    }
  };

  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsScheduleLoading(true);

    const startObj = scheduleData.type === 'scheduled' && scheduleData.startTime
      ? new Date(scheduleData.startTime)
      : new Date();

    const startTimeStr = startObj.toISOString();
    const endTimeStr = new Date(startObj.getTime() + scheduleData.durationMinutes * 60000).toISOString();

    try {
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings`, {
        method: 'POST',
        body: JSON.stringify({
          title: scheduleData.title,
          start_time: startTimeStr,
          end_time: endTimeStr,
          participant_ids: scheduleData.participantIds,
          co_host_ids: []
        })
      });
      if (!res) return;

      const data = await res.json();
      if (data.success && data.data?.meeting?.id) {
        setCreatedMeetingId(data.data.meeting.id);
        toast.success('Meeting Room Created!');
        fetchMeetings(); // Refresh history immediately
      } else {
        toast.error(data.message || 'Failed to schedule');
      }
    } catch (err) {
      toast.error('API Connection Error');
    } finally {
      setIsScheduleLoading(false);
    }
  };

  const handleStartCall = async (dmUser: any) => {
    try {
      toast.loading('Initiating secure call...', { id: 'start-call' });
      // 1. Create instant meeting
      const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/meetings`, {
        method: 'POST',
        body: JSON.stringify({
          title: `Direct Call with ${dmUser.name}`,
          start_time: new Date().toISOString(),
          end_time: new Date(Date.now() + 60 * 60000).toISOString(),
          participant_ids: [dmUser.id],
          co_host_ids: []
        })
      });
      if (!res) {
        toast.dismiss('start-call');
        return;
      }
      const data = await res.json();
      if (data.success && data.data?.meeting?.id) {
        const meetingId = data.data.meeting.id;

        // 2. Send automated message with meeting link
        const meetingLink = `${getFrontendOrigin()}/meeting/${meetingId}`;
        await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/direct`, {
          method: 'POST',
          body: JSON.stringify({
            recipient_id: dmUser.id,
            content: `📞 I've initiated a video call. Join here: ${meetingLink}`,
            type: 'text'
          })
        });

        toast.success('Call started!', { id: 'start-call' });
        // 3. Redirect to meeting room
        router.push(`/meeting?id=${meetingId}`);
      } else {
        toast.error('Failed to start call', { id: 'start-call' });
      }
    } catch (err) {
      toast.error('API Connection Error', { id: 'start-call' });
    }
  };

  const handleStartAudioCall = (dmUser: any) => {
    setOutgoingCall({
      recipient_id: dmUser.id,
      recipient_name: dmUser.name,
      recipient_avatar: dmUser.avatar_url
    });

    socketRef.current?.emit('call-user', {
      caller_id: user?.id,
      recipient_id: dmUser.id,
      caller_name: user?.name,
      caller_avatar: user?.avatar_url
    });
  };

  const toggleParticipant = (userId: number) => {
    setScheduleData(prev => {
      const isSelected = prev.participantIds.includes(userId);
      return {
        ...prev,
        participantIds: isSelected
          ? prev.participantIds.filter(id => id !== userId)
          : [...prev.participantIds, userId]
      };
    });
  };

  const allowedRoles = ['tenant_admin', 'host', 'member'];
  if (!isHydrated || !isAuthenticated || !user?.role || !allowedRoles.includes(user.role)) return null;

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-600">
      {/* Active Audio Call / Ringing UI */}
      <IncomingCallModal
        incomingCall={incomingCall}
        onAccept={() => {
          socketRef.current?.emit('accept-call', {
            caller_id: incomingCall.caller_id,
            recipient_id: user?.id,
            agora_channel: incomingCall.agora_channel
          });
          setActiveCall({
            peer_id: incomingCall.caller_id,
            peer_name: incomingCall.caller_name,
            peer_avatar: incomingCall.caller_avatar,
            agora_channel: incomingCall.agora_channel,
            is_caller: false
          });
          setIncomingCall(null);
        }}
        onDecline={() => {
          socketRef.current?.emit('decline-call', { caller_id: incomingCall.caller_id, recipient_id: user?.id });
          setIncomingCall(null);
        }}
      />

      <OutgoingCallWidget
        outgoingCall={outgoingCall}
        onCancel={() => {
          socketRef.current?.emit('cancel-call', { caller_id: user?.id, caller_name: user?.name, recipient_id: outgoingCall.recipient_id });
          setOutgoingCall(null);
        }}
      />

      <ActiveCallWidgetWrapper
        activeCall={activeCall}
        user={user}
        onEndCall={(duration: number) => {
          const safeDuration = duration || 0;
          socketRef.current?.emit('end-call', {
            caller_id: activeCall.is_caller ? user?.id : activeCall.peer_id,
            recipient_id: activeCall.is_caller ? activeCall.peer_id : user?.id,
            duration: safeDuration
          });
          setActiveCall(null);

          // Log it in DM
          authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/messaging/direct`, {
            method: 'POST',
            body: JSON.stringify({
              recipient_id: activeCall.peer_id,
              content: `📞 Audio call ended • ${Math.floor(safeDuration / 60)}m ${safeDuration % 60}s`,
              type: 'text'
            })
          }).then(() => {
            if (activeDM?.id === activeCall.peer_id) fetchDirectMessages(activeDM.id);
          });
        }}
      />

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-sm lg:hidden" onClick={() => setIsMobileSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 ${isSidebarCollapsed ? 'w-20' : 'w-72'} border-r border-slate-200 bg-white flex flex-col transition-all duration-300 lg:translate-x-0 ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className={`p-5 border-b border-slate-100 flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          <div className="flex items-center gap-3.5 overflow-hidden">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/20 flex-shrink-0">
              <Building className="w-5.5 h-5.5 text-white" />
            </div>
            {!isSidebarCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="whitespace-nowrap"
              >
                <span className="font-black text-slate-800 tracking-tight text-base">Workspace</span>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">Dashboard</p>
              </motion.div>
            )}
          </div>
          <button className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all" onClick={() => setIsMobileSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>

          {/* Desktop Collapse Toggle */}
          {!isSidebarCollapsed && (
            <button
              onClick={() => setIsSidebarCollapsed(true)}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className={`flex-1 p-4 ${isSidebarCollapsed ? 'space-y-4' : 'space-y-1.5'} overflow-y-auto custom-scrollbar`}>
          {(() => {
            const totalUnreadDMs = Object.values(unreadDMs).reduce((a, b) => a + b, 0);
            const totalUnreadChannels = Object.values(unreadChannels).reduce((a, b) => a + b, 0);
            const totalChatUnreads = totalUnreadDMs + totalUnreadChannels;

            return [
              { icon: <LayoutDashboard className="w-4.5 h-4.5" />, label: 'Overview', tab: 'overview' as const, roles: ['tenant_admin', 'host', 'member'] },
              { icon: <Users className="w-4.5 h-4.5" />, label: 'Team Members', tab: 'members' as const, roles: ['tenant_admin'] },
              { icon: <MessageSquare className="w-4.5 h-4.5" />, label: 'Team Chat', tab: 'chat' as const, roles: ['tenant_admin', 'host', 'member'], badgeCount: totalChatUnreads },
              { icon: <Video className="w-4.5 h-4.5" />, label: 'Meeting History', tab: 'history' as const, roles: ['tenant_admin', 'host', 'member'] },
              { icon: <Film className="w-4.5 h-4.5" />, label: 'Recordings', tab: 'recordings' as const, roles: ['tenant_admin', 'host'] },
              { icon: <ShieldAlert className="w-4.5 h-4.5" />, label: 'Audit Logs', tab: 'audit' as const, roles: ['tenant_admin'] },
              { icon: <CreditCard className="w-4.5 h-4.5" />, label: 'Billing & Plan', tab: 'billing' as const, roles: ['tenant_admin'] },
              { icon: <User className="w-4.5 h-4.5" />, label: 'My Profile', tab: 'profile' as const, roles: ['tenant_admin', 'host', 'member'] },
            ].filter(item => item.roles.includes(user?.role)).map(item => (
              <NavItem
                key={item.tab}
                icon={item.icon}
                label={item.label}
                active={activeTab === item.tab}
                collapsed={isSidebarCollapsed}
                badgeCount={(item as any).badgeCount}
                onClick={() => { setActiveTab(item.tab); setIsMobileSidebarOpen(false); }}
              />
            ));
          })()}
        </nav>

        <div className={`p-4 border-t border-slate-100 ${isSidebarCollapsed ? 'flex justify-center' : ''}`}>
          <button
            onClick={() => {
              setIsLoggingOut(true);
              setTimeout(() => {
                logout();
                router.push('/sign-in');
              }, 1500);
            }}
            title={isSidebarCollapsed ? "Log Out" : undefined}
            className={`flex items-center gap-3 ${isSidebarCollapsed ? 'justify-center w-10 h-10 p-0 rounded-xl' : 'w-full px-4 py-3 rounded-2xl'} text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all text-sm font-bold group`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-slate-50 group-hover:bg-red-100/50 transition-colors ${isSidebarCollapsed ? 'flex-shrink-0' : ''}`}>
              <LogOut className="w-4 h-4" />
            </div>
            {!isSidebarCollapsed && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#f8fafc] w-full min-w-0">
        <header className="h-16 lg:h-20 border-b border-slate-200 flex items-center justify-between px-6 lg:px-10 bg-white/80 backdrop-blur-3xl flex-shrink-0 relative z-20">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <button className="lg:hidden p-2.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-all" onClick={() => setIsMobileSidebarOpen(true)}>
              <Menu className="w-6 h-6" />
            </button>

            {/* Desktop Sidebar Toggle */}
            {isSidebarCollapsed && (
              <button
                onClick={() => setIsSidebarCollapsed(false)}
                className="hidden lg:flex p-2.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-all"
              >
                <Menu className="w-6 h-6" />
              </button>
            )}

            {/* Global Search */}
            <div className="relative hidden sm:block w-full group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 group-focus-within:text-indigo-600 transition-colors pointer-events-none" />
              <input
                type="text"
                placeholder="Search meetings, members, recordings..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value.length >= 2) setShowSearchDropdown(true);
                }}
                onFocus={() => searchQuery.length >= 2 && setShowSearchDropdown(true)}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3 pl-12 pr-4 text-sm text-slate-800 outline-none focus:border-indigo-500/30 focus:bg-white focus:ring-4 focus:ring-indigo-500/5 transition-all placeholder:text-slate-400 font-medium"
              />

              {/* Search Results Dropdown */}
              <AnimatePresence>
                {showSearchDropdown && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowSearchDropdown(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden z-20 max-h-[500px] flex flex-col"
                    >
                      <div className="overflow-y-auto custom-scrollbar p-2">
                        {isSearching ? (
                          <div className="p-10 text-center">
                            <div className="w-8 h-8 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
                            <p className="text-sm font-bold text-slate-500">Searching resources...</p>
                          </div>
                        ) : searchResults && (searchResults.meetings.length > 0 || searchResults.members.length > 0 || searchResults.recordings.length > 0) ? (
                          <div className="space-y-4 p-2">
                            {searchResults.meetings.length > 0 && (
                              <div>
                                <h3 className="text-[10px] uppercase font-black text-slate-400 px-3 py-2 tracking-widest">Meetings</h3>
                                <div className="space-y-1">
                                  {searchResults.meetings.map((m) => (
                                    <button
                                      key={m.id}
                                      onClick={() => { router.push(`/meeting/${m.id}`); setShowSearchDropdown(false); }}
                                      className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-all text-left group"
                                    >
                                      <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                                        <Video className="w-5 h-5" />
                                      </div>
                                      <div>
                                        <p className="text-sm font-black text-slate-800">{m.title}</p>
                                        <p className="text-[10px] text-slate-500 font-bold uppercase">{m.status} • {new Date(m.created_at).toLocaleDateString()}</p>
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {searchResults.members.length > 0 && (
                              <div>
                                <h3 className="text-[10px] uppercase font-black text-slate-400 px-3 py-2 tracking-widest">Members</h3>
                                <div className="space-y-1">
                                  {searchResults.members.map((m) => (
                                    <button
                                      key={m.id}
                                      onClick={() => { setActiveTab('members'); setShowSearchDropdown(false); }}
                                      className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-all text-left group"
                                    >
                                      <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-black text-sm">
                                        {m.name.charAt(0)}
                                      </div>
                                      <div>
                                        <p className="text-sm font-black text-slate-800">{m.name}</p>
                                        <p className="text-[10px] text-slate-500 font-bold">{m.email}</p>
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {searchResults.recordings.length > 0 && (
                              <div>
                                <h3 className="text-[10px] uppercase font-black text-slate-400 px-3 py-2 tracking-widest">Recordings</h3>
                                <div className="space-y-1">
                                  {searchResults.recordings.map((r) => (
                                    <button
                                      key={r.id}
                                      onClick={() => { setActiveTab('recordings'); setShowSearchDropdown(false); }}
                                      className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-all text-left group"
                                    >
                                      <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
                                        <Film className="w-5 h-5" />
                                      </div>
                                      <div>
                                        <p className="text-sm font-black text-slate-800">{r.meeting_title}</p>
                                        <p className="text-[10px] text-slate-500 font-bold uppercase">Recording • {new Date(r.created_at).toLocaleDateString()}</p>
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-10 text-center">
                            <p className="text-sm font-bold text-slate-500">No results found for "{searchQuery}"</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-6">
            <NotificationCenter
              onDirectMessageClick={(senderId) => {
                const member = members.find(m => m.id === senderId);
                if (member) {
                  setActiveDM(member);
                  setActiveTab('chat');
                }
              }}
            />
            <div className="hidden sm:block h-10 w-[1px] bg-slate-100" />
            <div className="flex items-center gap-3 lg:gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-black text-slate-800 leading-tight">{user?.name}</p>
                <p className="text-[10px] text-indigo-600 font-bold tracking-widest uppercase mt-0.5">
                  {user?.role === 'tenant_admin' ? 'Admin Access' : user?.role === 'host' ? 'Host Access' : 'Member Access'}
                </p>
              </div>
              <div className="relative">
                <button
                  onClick={() => setActiveTab('profile')}
                  className="w-10 h-10 lg:w-11 lg:h-11 rounded-3xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-indigo-500/20 overflow-hidden hover:scale-105 transition-transform"
                >
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    user?.name?.charAt(0).toUpperCase()
                  )}
                </button>
                <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${(user?.id ? statuses[user.id as any] : 'online') === 'online' ? 'bg-emerald-500' :
                  (user?.id ? statuses[user.id as any] : 'offline') === 'in_meeting' ? 'bg-rose-500' : 'bg-slate-300'
                  }`} />
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="space-y-6 lg:space-y-8"
            >
              {activeTab === 'overview' ? (
                <OverviewTab
                  members={members}
                  meetings={meetings}
                  currentPlanName={currentPlanName}
                  setIsScheduleModalOpen={setIsScheduleModalOpen}
                  setCreatedMeetingId={setCreatedMeetingId}
                  setIsInviteModalOpen={setIsInviteModalOpen}
                  setActiveTab={setActiveTab}
                  setEditData={setEditData}
                  setIsEditModalOpen={setIsEditModalOpen}
                  handleDelete={handleDelete}
                  setIsJoinModalOpen={setIsJoinModalOpen}
                  currentUserId={user?.id}
                  role={user?.role}
                  router={router}
                  isLoading={isMembersLoading || isMeetingsLoading}
                  onStartAudioCall={handleStartAudioCall}
                  onQuickCall={() => setIsQuickCallModalOpen(true)}
                />
              ) : activeTab === 'members' ? (
                <MembersTab
                  members={members}
                  total={membersTotal}
                  currentPage={membersPage}
                  onPageChange={fetchMembers}
                  isLoading={isMembersLoading}
                  user={user}
                  setIsInviteModalOpen={setIsInviteModalOpen}
                  setEditData={setEditData}
                  setIsEditModalOpen={setIsEditModalOpen}
                  handleDelete={handleDelete}
                  onStartChat={(member) => {
                    setActiveDM(member);
                    setActiveTab('chat');
                  }}
                />
              ) : activeTab === 'chat' ? (
                <ChatTab
                  channels={channels}
                  activeChannel={activeChannel}
                  setActiveChannel={setActiveChannel}
                  activeDM={activeDM}
                  setActiveDM={setActiveDM}
                  setIsCreateChannelModalOpen={setIsCreateChannelModalOpen}
                  channelMessages={channelMessages}
                  user={user}
                  members={members}
                  isChatLoading={isChatLoading}
                  isMessagesLoading={isMessagesLoading}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  handleSendMessage={handleSendMessage}
                  onStartAudioCall={handleStartAudioCall}
                />
              ) : activeTab === 'billing' ? (
                <BillingTab
                  tenantInfo={tenantInfo}
                  currentPlanName={currentPlanName}
                  members={members}
                  plans={plans}
                  fetchTenantInfo={fetchTenantInfo}
                  fetchPlans={fetchPlans}
                  onUpgrade={handleUpgrade}
                  isUpgrading={isUpgrading}
                />
              ) : activeTab === 'history' ? (
                <HistoryTab
                  meetings={meetings}
                  total={meetingsTotal}
                  currentPage={meetingsPage}
                  onPageChange={fetchMeetings}
                  isLoading={isMeetingsLoading}
                  handleGenerateGuestLink={handleGenerateGuestLink}
                  setEditingMeeting={setEditingMeeting}
                  setIsEditMeetingModalOpen={setIsEditMeetingModalOpen}
                  handleDeleteMeeting={handleDeleteMeeting}
                  isDeleteMeetingLoading={isDeleteMeetingLoading}
                  router={router}
                  fetchMeetings={() => fetchMeetings(meetingsPage)}
                />
              ) : activeTab === 'recordings' ? (
                <RecordingsTab
                  recordings={recordings}
                  total={recordingsTotal}
                  currentPage={recordingsPage}
                  onPageChange={fetchRecordings}
                  isRecordingsLoading={isRecordingsLoading}
                  fetchRecordings={() => fetchRecordings(recordingsPage)}
                  formatDuration={formatDuration}
                  formatFileSize={formatFileSize}
                  setActiveVideo={setActiveVideo}
                  setIsVideoModalOpen={setIsVideoModalOpen}
                  handleDeleteRecording={handleDeleteRecording}
                  isDeletingRecording={isDeletingRecording}
                />
              ) : activeTab === 'profile' ? (
                <ProfileTab />
              ) : activeTab === 'audit' ? (
                <AuditTab />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-6 py-24 bg-white border border-slate-200 rounded-[2.5rem] shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
                  <div className="w-20 h-20 rounded-[2.5rem] bg-slate-50 border border-slate-100 flex items-center justify-center shadow-sm">
                    <Settings className="w-10 h-10 text-slate-300" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">Settings coming soon</h3>
                    <p className="text-slate-500 max-w-xs mx-auto text-sm mt-2 font-medium">Organization security and advanced workspace configurations are currently under development.</p>
                  </div>
                  <button onClick={() => setActiveTab('overview')} className="text-indigo-600 text-sm font-black hover:text-indigo-700 transition-colors uppercase tracking-widest underline underline-offset-8 decoration-indigo-200">← Back to Overview</button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Invite Member Modal */}
      <AnimatePresence>
        {isInviteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInviteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white border border-slate-200 rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600" />
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="absolute top-6 right-6 w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="mb-8">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Invite to Workspace</h2>
                <p className="text-sm text-slate-500 mt-1">Grow your team and collaborate together.</p>
              </div>

              <form onSubmit={handleInvite} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Full Name</label>
                  <input type="text" placeholder="Alice Smith" required value={inviteData.name} onChange={e => setInviteData({ ...inviteData, name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all placeholder:text-slate-400 font-medium" />
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Workspace ID</label>
                  <div className="flex gap-2">
                    <input type="text" placeholder="alice.s" required value={inviteData.email_username} onChange={e => setInviteData({ ...inviteData, email_username: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 outline-none transition-all placeholder:text-slate-400 font-medium" />
                    <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 text-[10px] text-slate-500 flex items-center shrink-0 font-black uppercase tracking-tighter">
                      @workspace
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Temporary Password</label>
                  <input type="password" placeholder="••••••••" required value={inviteData.password} onChange={e => setInviteData({ ...inviteData, password: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 outline-none transition-all placeholder:text-slate-400 font-mono" />
                </div>

                <button type="submit" disabled={isLoading} className="w-full py-4 mt-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm transition-all disabled:opacity-50 shadow-xl shadow-indigo-600/20 active:scale-[0.98]">
                  {isLoading ? 'Processing...' : 'Generate Account'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Edit Member Modal */}
      <AnimatePresence>
        {isEditModalOpen && editData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white border border-slate-200 rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl overflow-hidden"
            >
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="absolute top-6 right-6 w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="mb-8">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Configure Account</h2>
                <p className="text-sm text-slate-500 mt-1">Update privileges for {editData.name}.</p>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Full Name</label>
                  <input type="text" required value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 outline-none transition-all font-medium" />
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Access Role</label>
                  <select value={editData.role} onChange={e => setEditData({ ...editData, role: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 outline-none transition-all font-bold appearance-none">
                    <option value="member">Workspace Member</option>
                    <option value="host">Authorized Host</option>
                    <option value="tenant_admin">Full Administrator</option>
                  </select>
                </div>

                <button type="submit" disabled={isEditLoading} className="w-full py-4 mt-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-sm transition-all disabled:opacity-50 shadow-xl shadow-slate-900/10">
                  {isEditLoading ? 'Applying...' : 'Save Profile Changes'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Schedule Meeting Modal */}
      <AnimatePresence>
        {isScheduleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setIsScheduleModalOpen(false); setCurrentStep(1); }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white border border-slate-200 rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden"
            >
              <button
                onClick={() => { setIsScheduleModalOpen(false); setCurrentStep(1); }}
                className="absolute top-10 right-6 w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all z-10"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Stepper Indicator */}
              <div className="flex gap-2 mb-6 px-1">
                <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 1 ? 'bg-indigo-600' : 'bg-slate-100'}`} />
                <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 2 ? 'bg-indigo-600' : 'bg-slate-100'}`} />
              </div>

              <div className="mb-6 flex-shrink-0">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                  {currentStep === 1 ? 'Room Details' : 'Invite Team'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {currentStep === 1 ? 'Set the basic configuration for your session.' : 'Select the members who should join this meeting.'}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">

                <form onSubmit={handleScheduleMeeting} className="space-y-5 flex-1 pr-2 pb-2">
                  {currentStep === 1 && (
                    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                      <div className="space-y-2">
                        <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Meeting Title</label>
                        <input
                          type="text"
                          placeholder="Marketing Sync"
                          required
                          value={scheduleData.title}
                          onChange={e => setScheduleData({ ...scheduleData, title: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 outline-none transition-all font-medium"
                        />
                      </div>

                      <div className="relative flex bg-slate-100 rounded-2xl p-1.5 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setScheduleData({ ...scheduleData, type: 'instant' })}
                          className={`relative z-10 flex-1 py-3 text-xs font-black rounded-xl transition-all ${scheduleData.type === 'instant' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                          {scheduleData.type === 'instant' && (
                            <motion.div
                              layoutId="activeTabBackground"
                              className="absolute inset-0 bg-white rounded-xl shadow-sm z-[-1]"
                              transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
                            />
                          )}
                          Instant
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduleData({ ...scheduleData, type: 'scheduled' })}
                          className={`relative z-10 flex-1 py-3 text-xs font-black rounded-xl transition-all ${scheduleData.type === 'scheduled' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                          {scheduleData.type === 'scheduled' && (
                            <motion.div
                              layoutId="activeTabBackground"
                              className="absolute inset-0 bg-white rounded-xl shadow-sm z-[-1]"
                              transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
                            />
                          )}
                          Schedule
                        </button>
                      </div>

                      <AnimatePresence mode="wait">
                        {scheduleData.type === 'scheduled' && (
                          <motion.div
                            initial={{ height: 0, opacity: 0, y: -10 }}
                            animate={{ height: 'auto', opacity: 1, y: 0 }}
                            exit={{ height: 0, opacity: 0, y: -10 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            className="overflow-hidden space-y-2"
                          >
                            <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Start Time</label>
                            <input
                              type="datetime-local"
                              required={scheduleData.type === 'scheduled'}
                              value={scheduleData.startTime}
                              onChange={e => setScheduleData({ ...scheduleData, startTime: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 outline-none transition-all font-bold [color-scheme:light]"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="space-y-2">
                        <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Duration (Minutes)</label>
                        <input
                          type="number"
                          min="5"
                          required
                          value={scheduleData.durationMinutes}
                          onChange={e => setScheduleData({ ...scheduleData, durationMinutes: parseInt(e.target.value) || 60 })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500/40 outline-none transition-all font-bold"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => { if (scheduleData.title) setCurrentStep(2); else toast.error('Please enter a meeting title'); }}
                        className="w-full py-4 mt-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-sm transition-all shadow-xl shadow-indigo-900/10 flex items-center justify-center gap-2 group"
                      >
                        Next Step
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                      <div className="space-y-3">
                        <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Invite Participants</label>
                        <div className="space-y-2">
                          {members.filter(m => m.id !== user.id).map((member: any) => (
                            <div
                              key={member.id}
                              onClick={() => toggleParticipant(member.id)}
                              className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${scheduleData.participantIds.includes(member.id)
                                ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                                : 'bg-white border-slate-100 hover:border-slate-200'
                                }`}
                            >
                              <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${scheduleData.participantIds.includes(member.id)
                                ? 'bg-indigo-600 border-indigo-600'
                                : 'bg-white border-slate-300'
                                }`}>
                                {scheduleData.participantIds.includes(member.id) && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">{member.name}</p>
                                <p className="text-[10px] text-slate-400 truncate">{member.email}</p>
                              </div>
                            </div>
                          ))}
                          {members.filter(m => m.id !== user.id).length === 0 && (
                            <p className="text-xs text-slate-400 italic text-center py-4">No other workspace members to invite.</p>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 font-medium px-1">Selected: {scheduleData.participantIds.length} users</p>
                      </div>

                      {createdMeetingId && (
                        <div className="p-5 border border-indigo-100 bg-indigo-50/50 rounded-2xl space-y-4">
                          <div className="flex justify-between items-center">
                            <p className="text-[10px] text-indigo-600 font-black uppercase tracking-widest">Room Ready</p>
                            <code className="text-[11px] bg-white px-2 py-1 rounded-lg border border-indigo-100 text-slate-600 font-mono">{getFrontendOrigin()}/meeting?id={createdMeetingId}</code>
                          </div>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => router.push(`/meeting?id=${createdMeetingId}`)} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-3 text-sm font-black transition-all shadow-lg shadow-indigo-600/20">
                              Join Room
                            </button>
                            <button type="button" onClick={() => { navigator.clipboard.writeText(`${getFrontendOrigin()}/meeting?id=${createdMeetingId}`); toast.success('Link copied!'); }} className="px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-sm font-black transition-all">
                              Copy
                            </button>
                          </div>
                        </div>
                      )}

                      {!createdMeetingId && (
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => setCurrentStep(1)}
                            className="px-6 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black text-sm transition-all hover:bg-slate-50"
                          >
                            Back
                          </button>
                          <button type="submit" disabled={isScheduleLoading} className="flex-1 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl font-black text-sm transition-all disabled:opacity-50 shadow-xl shadow-blue-600/20 active:scale-[0.98]">
                            {isScheduleLoading ? 'Initializing...' : 'Create Meeting Room'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Meeting Modal */}
      <AnimatePresence>
        {isEditMeetingModalOpen && editingMeeting && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditMeetingModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white border border-slate-200 rounded-[2.5rem] p-10 w-full max-w-xl shadow-2xl overflow-hidden"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Modify Session</h2>
                <p className="text-slate-500 mt-1 text-sm">Update the details for this meeting.</p>
              </div>

              <form onSubmit={handleUpdateMeeting} className="space-y-6 relative z-10">
                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Meeting Title</label>
                  <input
                    type="text"
                    required
                    value={editingMeeting.title}
                    onChange={(e) => setEditingMeeting({ ...editingMeeting, title: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-800 focus:border-indigo-500/40 transition-all outline-none font-medium"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Description</label>
                  <textarea
                    rows={4}
                    placeholder="What is this session about?"
                    value={editingMeeting.description || ''}
                    onChange={(e) => setEditingMeeting({ ...editingMeeting, description: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-800 focus:border-indigo-500/40 transition-all outline-none resize-none font-medium"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditMeetingModalOpen(false)}
                    className="flex-1 py-4 rounded-2xl border border-slate-200 text-slate-600 font-black hover:bg-slate-50 transition-all text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-4 rounded-2xl bg-indigo-600 text-white font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/20 text-sm"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Channel Modal */}
      <AnimatePresence>
        {isCreateChannelModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateChannelModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white border border-slate-200 rounded-[2.5rem] shadow-2xl p-10 overflow-hidden"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
                  <Hash className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">New Channel</h2>
                  <p className="text-slate-500 text-sm">Create a workspace-wide chat room.</p>
                </div>
              </div>

              <form onSubmit={handleCreateChannel} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] uppercase font-black text-slate-400 ml-1 tracking-widest">Channel Name</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors">
                      <Hash className="w-4.5 h-4.5" />
                    </div>
                    <input
                      required
                      type="text"
                      value={newChannelName}
                      onChange={(e) => setNewChannelName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                      placeholder="general-sync"
                      className="w-full bg-slate-50 border border-slate-100 focus:border-indigo-500/40 rounded-2xl pl-12 pr-5 py-4 text-slate-800 placeholder:text-slate-400 transition-all outline-none focus:ring-4 focus:ring-indigo-500/5 font-medium"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 px-1 font-medium">Use lowercase and hyphens for a clean look.</p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateChannelModalOpen(false)}
                    className="flex-1 py-4 rounded-2xl border border-slate-200 text-slate-600 font-black hover:bg-slate-50 transition-all text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingChannel}
                    className="flex-1 py-4 rounded-2xl bg-indigo-600 text-white font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/20 disabled:opacity-50 text-sm"
                  >
                    {isCreatingChannel ? 'Creating...' : 'Launch Channel'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Video Player Modal */}
      <AnimatePresence>
        {isVideoModalOpen && activeVideo && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-10">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsVideoModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="relative w-full max-w-5xl aspect-video bg-black rounded-[3rem] overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.5)] border border-white/10 group"
            >
              <div className="absolute top-6 right-6 z-50 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setIsVideoModalOpen(false)}
                  className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-xl transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="absolute inset-0 flex items-center justify-center">
                <video
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                  src="https://www.w3schools.com/html/mov_bbb.mp4"
                />
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                <h3 className="text-2xl font-black text-white tracking-tight mb-2">{activeVideo.meeting_title || 'Meeting Recording'}</h3>
                <div className="flex items-center gap-3 text-slate-300 font-bold text-sm">
                  <span className="bg-white/10 px-2 py-0.5 rounded-lg border border-white/5">{new Date(activeVideo.created_at).toLocaleDateString()}</span>
                  <span className="w-1 h-1 bg-white/30 rounded-full" />
                  <span>{formatDuration(activeVideo.duration_seconds)}</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Logout Animation Overlay */}
      <AnimatePresence>
        {isLoggingOut && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center text-center p-6"
          >
            <div className="relative mb-8">
              <motion.div
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: [0, 1.2, 1], rotate: 0 }}
                transition={{ duration: 0.6, times: [0, 0.7, 1] }}
                className="w-24 h-24 rounded-[2.5rem] bg-slate-50 border border-slate-100 flex items-center justify-center shadow-lg relative z-10"
              >
                <CheckCircle2 className="w-12 h-12 text-indigo-600" />
              </motion.div>
              <motion.div
                animate={{ scale: [1, 1.4], opacity: [0.3, 0] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="absolute inset-0 rounded-full bg-indigo-500/10"
              />
            </div>

            <div className="space-y-4">
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-4xl font-black text-slate-800 tracking-tight"
              >
                Logging Out
              </motion.h2>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-slate-500 text-lg font-medium"
              >
                Securely terminating your workspace session...
              </motion.p>
            </div>

            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.5, ease: "linear" }}
              className="w-full max-w-[280px] h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-50 mt-10"
            >
              <motion.div
                animate={{ x: ["-100%", "0%"] }}
                transition={{ duration: 1.5, ease: "linear" }}
                className="h-full bg-indigo-600"
              />
            </motion.div>
            <p className="text-[10px] text-slate-400 font-black tracking-[0.2em] uppercase mt-6">Clearing administrative cache...</p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Join Meeting Modal */}
      <AnimatePresence>
        {isJoinModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsJoinModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100"
            >
              <div className="px-8 pt-8 pb-6 text-center">
                <div className="w-16 h-16 rounded-[2rem] bg-blue-50 flex items-center justify-center mx-auto mb-6 shadow-inner border border-blue-100">
                  <ArrowUpRight className="w-8 h-8 text-blue-600" />
                </div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Join Meeting</h2>
                <p className="text-slate-400 text-sm mt-2 font-medium">Enter the meeting ID or invite link to join.</p>
              </div>

              <div className="px-8 pb-10 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Meeting Identifier</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors">
                      <Hash className="w-5 h-5" />
                    </div>
                    <input
                      type="text"
                      placeholder="Enter ID or Paste URL"
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-blue-600/5 focus:border-blue-600 focus:bg-white outline-none transition-all placeholder:text-slate-300"
                      value={joinMeetingId}
                      onChange={(e) => setJoinMeetingId(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && joinMeetingId.trim()) {
                          // Extract ID if URL is pasted
                          const id = joinMeetingId.includes('/') ? joinMeetingId.split('/').pop() : joinMeetingId;
                          router.push(`/meeting/${id}`);
                          setIsJoinModalOpen(false);
                          setJoinMeetingId('');
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setIsJoinModalOpen(false)}
                    className="flex-1 px-6 py-4 rounded-2xl text-sm font-black text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (!joinMeetingId.trim()) return;
                      const id = joinMeetingId.includes('/') ? joinMeetingId.split('/').pop() : joinMeetingId;
                      router.push(`/meeting/${id}`);
                      setIsJoinModalOpen(false);
                      setJoinMeetingId('');
                    }}
                    disabled={!joinMeetingId.trim()}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-2xl text-sm font-black shadow-xl shadow-blue-600/20 transition-all"
                  >
                    Join Now
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Call Modal */}
      <AnimatePresence>
        {isQuickCallModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsQuickCallModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/20">
                    <Phone className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Quick Call</h2>
                    <p className="text-sm text-slate-500 font-medium">Select a team member to start a call</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsQuickCallModalOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-slate-800 transition-all shadow-sm"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 border-b border-slate-50">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search members..."
                    className="w-full bg-slate-100/50 border border-transparent focus:border-blue-500/20 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium outline-none transition-all"
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                {members
                  .filter(m => m.id !== user?.id && m.name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .sort((a, b) => {
                    const statusA = statuses[a.id] || 'offline';
                    const statusB = statuses[b.id] || 'offline';
                    if (statusA === 'online' && statusB !== 'online') return -1;
                    if (statusA !== 'online' && statusB === 'online') return 1;
                    return 0;
                  })
                  .map((member: any) => {
                    const status = statuses[member.id] || 'offline';
                    return (
                      <button
                        key={member.id}
                        onClick={() => {
                          handleStartAudioCall(member);
                          setIsQuickCallModalOpen(false);
                        }}
                        className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group"
                      >
                        <div className="relative">
                          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-base font-black shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'
                            }`} />
                        </div>
                        <div className="flex-1 text-left">
                          <p className="text-sm font-black text-slate-800 tracking-tight">{member.name}</p>
                          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-0.5">{status}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-sm">
                          <Phone className="w-4 h-4" />
                        </div>
                      </button>
                    );
                  })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TenantAdminDashboard() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-black text-[10px] uppercase tracking-widest animate-pulse">Initializing Workspace...</p>
        </div>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
