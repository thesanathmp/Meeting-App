// ─── Meeting Status ─────────────────────────────────────────────────
export const MEETING_STATUS = {
  SCHEDULED: 'scheduled',
  LIVE: 'live',
  ENDED: 'ended',
  CANCELLED: 'cancelled',
} as const;

export type MeetingStatus = (typeof MEETING_STATUS)[keyof typeof MEETING_STATUS];

// ─── Participant Role (within meeting) ──────────────────────────────
export const PARTICIPANT_ROLE = {
  HOST: 'host',
  CO_HOST: 'co_host',
  PRESENTER: 'presenter',
  ATTENDEE: 'attendee',
} as const;

export type ParticipantRole = (typeof PARTICIPANT_ROLE)[keyof typeof PARTICIPANT_ROLE];

// ─── Participant Status ─────────────────────────────────────────────
export const PARTICIPANT_STATUS = {
  JOINED: 'joined',
  LEFT: 'left',
  KICKED: 'kicked',
} as const;

export type ParticipantStatus = (typeof PARTICIPANT_STATUS)[keyof typeof PARTICIPANT_STATUS];

// ─── User Role (system-level) ───────────────────────────────────────
export const USER_ROLE = {
  ADMIN: 'admin',
  HOST: 'host',
  MEMBER: 'member',
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

// ─── Channel Type ───────────────────────────────────────────────────
export const CHANNEL_TYPE = {
  TENANT_WIDE: 'tenant_wide',
  CONTEXT: 'context',
  PRIVATE: 'private',
} as const;

export type ChannelType = (typeof CHANNEL_TYPE)[keyof typeof CHANNEL_TYPE];

// ─── Message Type ───────────────────────────────────────────────────
export const MESSAGE_TYPE = {
  TEXT: 'text',
  FILE: 'file',
  MEETING_LINK: 'meeting_link',
  SYSTEM: 'system',
} as const;

export type MessageType = (typeof MESSAGE_TYPE)[keyof typeof MESSAGE_TYPE];

// ─── Notification Type ──────────────────────────────────────────────
export const NOTIFICATION_TYPE = {
  EMAIL: 'email',
  IN_APP: 'in_app',
  PUSH: 'push',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

// ─── Invite Status ──────────────────────────────────────────────────
export const INVITE_STATUS = {
  PENDING: 'pending',
  USED: 'used',
  EXPIRED: 'expired',
  REVOKED: 'revoked',
} as const;

export type InviteStatus = (typeof INVITE_STATUS)[keyof typeof INVITE_STATUS];

// ─── Recording Status ───────────────────────────────────────────────
export const RECORDING_STATUS = {
  PROCESSING: 'processing',
  READY: 'ready',
  ERROR: 'error',
  DELETED: 'deleted',
} as const;

export type RecordingStatus = (typeof RECORDING_STATUS)[keyof typeof RECORDING_STATUS];

// ─── Breakout Room Status ───────────────────────────────────────────
export const BREAKOUT_STATUS = {
  ACTIVE: 'active',
  ENDED: 'ended',
} as const;

export type BreakoutStatus = (typeof BREAKOUT_STATUS)[keyof typeof BREAKOUT_STATUS];

// ─── Audit Events (comprehensive) ──────────────────────────────────
export const AUDIT_EVENT = {
  // Auth
  USER_REGISTERED: 'user_registered',
  USER_LOGIN: 'user_login',
  // Meeting lifecycle
  MEETING_CREATED: 'meeting_created',
  MEETING_UPDATED: 'meeting_updated',
  MEETING_STARTED: 'meeting_started',
  MEETING_ENDED: 'meeting_ended',
  MEETING_DELETED: 'meeting_deleted',
  // Participants
  PARTICIPANT_JOINED: 'participant_joined',
  PARTICIPANT_LEFT: 'participant_left',
  PARTICIPANT_KICKED: 'participant_kicked',
  CO_HOST_PROMOTED: 'co_host_promoted',
  CO_HOST_DEMOTED: 'co_host_demoted',
  // Guest
  GUEST_INVITED: 'guest_invited',
  GUEST_LINK_REVOKED: 'guest_link_revoked',
  GUEST_JOINED: 'guest_joined',
  // Recording
  RECORDING_STARTED: 'recording_started',
  RECORDING_STOPPED: 'recording_stopped',
  // Breakout
  BREAKOUT_CREATED: 'breakout_created',
  BREAKOUT_ENDED: 'breakout_ended',
  BREAKOUT_SWITCHED: 'breakout_switched',
  // Annotation
  ANNOTATION_STARTED: 'annotation_started',
  ANNOTATION_STOPPED: 'annotation_stopped',
  // Messaging
  CHANNEL_CREATED: 'channel_created',
  CHANNEL_ARCHIVED: 'channel_archived',
  MESSAGE_SENT: 'message_sent',
  DM_SENT: 'dm_sent',
  // Admin
  TENANT_CREATED: 'tenant_created',
  TENANT_UPDATED: 'tenant_updated',
  PLAN_CHANGED: 'plan_changed',
  SETTING_CHANGED: 'setting_changed',
  // Host enforcement
  HOST_LEFT_GRACE_STARTED: 'host_left_grace_started',
  HOST_GRACE_EXPIRED: 'host_grace_expired',
} as const;

export type AuditEvent = (typeof AUDIT_EVENT)[keyof typeof AUDIT_EVENT];

// ─── Meeting Status Transitions ─────────────────────────────────────
export const MEETING_STATUS_TRANSITIONS: Record<MeetingStatus, MeetingStatus[]> = {
  scheduled: ['live', 'cancelled'],
  live: ['ended'],
  ended: [],
  cancelled: [],
};

// ─── WebRTC Token TTL (seconds) ─────────────────────────────────────
export const WEBRTC_TOKEN_TTL = 3600;

// ─── Guest Link Defaults ────────────────────────────────────────────
export const GUEST_LINK_TTL_HOURS = 24;
export const HOST_GRACE_PERIOD_DEFAULT = 120; // seconds
