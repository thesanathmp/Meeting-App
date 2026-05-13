import type { Knex } from 'knex';
import db from '../core/database.js';

/**
 * Creates a new meeting record.
 */
export async function createMeeting(data: any, trx?: Knex.Transaction) {
  const query = (trx || db)('meetings');
  const [meeting] = await query.insert({
    title: data.title,
    description: data.description,
    host_id: data.host_id,
    status: data.status || 'scheduled',
    start_time: data.start_time,
    end_time: data.end_time,
    settings: data.settings || {},
    time_zone: data.time_zone || 'UTC',
    tenant_id: data.tenant_id,
    max_participants_override: data.max_participants_override,
    host_grace_period_seconds: data.host_grace_period_seconds || 120
  }).returning('*');
  
  return meeting;
}

/**
 * Adds a participant to a meeting.
 */
export async function addParticipant(data: any, trx?: Knex.Transaction) {
  const query = (trx || db)('participants');
  const [participant] = await query.insert({
    meeting_id: data.meeting_id,
    user_id: data.user_id,
    name: data.name,
    email: data.email,
    role: data.role,
    tenant_id: data.tenant_id,
    is_guest: data.is_guest || false
  }).returning('*');
  
  return participant;
}

/**
 * Records a moderation or administrative action in the audit logs.
 */
export async function logMeetingAction(data: {
  user_id: number;
  action_type: string;
  description: string;
  meeting_id: string;
  metadata?: any;
}, trx?: Knex.Transaction) {
  const query = (trx || db)('audit_logs');
  return query.insert({
    actor_id: data.user_id,
    action: data.action_type,
    meeting_id: data.meeting_id,
    metadata: {
      ...data.metadata,
      meeting_id: data.meeting_id,
      description: data.description
    }
  });
}

/**
 * Finds a meeting by its UUID.
 */
export async function findMeetingById(id: string, trx?: Knex.Transaction) {
  // Validate UUID format to prevent database syntax errors on malformed IDs (e.g., from manual URL entry)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!id || !uuidRegex.test(id)) return null;

  return (trx || db)('meetings')
    .leftJoin('tenants', 'meetings.tenant_id', 'tenants.id')
    .leftJoin('plans', 'tenants.plan_id', 'plans.id')
    .where('meetings.id', id)
    .select(
      'meetings.*',
      'plans.session_time_limit_mins',
      'plans.max_breakout_rooms',
      'plans.name as plan_name',
      'plans.monthly_price',
      'plans.currency',
      'plans.icon_key'
    )
    .first();
}

/**
 * Lists meetings for a specific tenant with pagination.
 */
export async function listMeetingsByTenant(tenant_id: number, page: number = 1, limit: number = 10) {
  const offset = (page - 1) * limit;

  const meetingsQuery = db('meetings')
    .where({ tenant_id })
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset(offset);

  const countQuery = db('meetings')
    .where({ tenant_id })
    .count('id as total')
    .first();

  const [meetings, countData] = await Promise.all([meetingsQuery, countQuery]);

  return {
    meetings,
    total: parseInt(countData?.total as string) || 0
  };
}

/**
 * Lists meetings where a specific user is a participant with pagination.
 */
export async function listMeetingsByUser(user_id: number, page: number = 1, limit: number = 10) {
  const offset = (page - 1) * limit;

  const meetingsQuery = db('meetings')
    .join('participants', 'meetings.id', 'participants.meeting_id')
    .where('participants.user_id', user_id)
    .select('meetings.*')
    .orderBy('meetings.created_at', 'desc')
    .limit(limit)
    .offset(offset);

  const countQuery = db('meetings')
    .join('participants', 'meetings.id', 'participants.meeting_id')
    .where('participants.user_id', user_id)
    .count('meetings.id as total')
    .first();

  const [meetings, countData] = await Promise.all([meetingsQuery, countQuery]);

  return {
    meetings,
    total: parseInt(countData?.total as string) || 0
  };
}

/**
 * Retrieves all participants for a meeting.
 */
export async function getMeetingParticipants(meeting_id: string, trx?: Knex.Transaction) {
  return (trx || db)('participants')
    .leftJoin('users', 'participants.user_id', 'users.id')
    .where({ 'participants.meeting_id': meeting_id })
    .select(
      'participants.id',
      'participants.meeting_id',
      'participants.user_id',
      'participants.name',
      'participants.email',
      'participants.role',
      'participants.joined_at',
      'participants.left_at',
      'participants.connection_id',
      'participants.breakout_room_id',
      'participants.is_audio_muted',
      'participants.is_video_muted',
      'participants.is_guest',
      'participants.created_at',
      'participants.updated_at',
      'users.avatar_url'
    )
    .orderBy('participants.role', 'asc');
}

/**
 * Finds a specific participant in a meeting.
 */
export async function findParticipant(meeting_id: string, user_id: number, trx?: Knex.Transaction) {
  return (trx || db)('participants').where({ meeting_id: meeting_id, user_id: user_id }).first();
}

/**
 * Updates meeting details.
 */
export async function updateMeeting(id: string, data: any, trx?: Knex.Transaction) {
  const query = (trx || db)('meetings');
  return query.where({ id }).update({
    ...data,
    updated_at: db.fn.now()
  });
}

/**
 * Deletes a meeting and all associated participants/breakout rooms.
 */
export async function deleteMeeting(id: string, trx?: Knex.Transaction) {
  const query = (trx || db)('meetings');
  return query.where({ id }).del();
}

/**
 * Updates ONLY the meeting status.
 */
export async function updateMeetingStatus(id: string, status: string, trx?: Knex.Transaction) {
  const query = (trx || db)('meetings');
  return query.where({ id }).update({ status, updated_at: db.fn.now() });
}

/**
 * Updates a specific participant's record (e.g., left_at).
 */
export async function updateParticipantStatus(meeting_id: string, user_id: number, data: any) {
  return db('participants').where({ meeting_id: meeting_id, user_id: user_id }).update({
    ...data,
    updated_at: db.fn.now()
  });
}

/**
 * Promotes a user to co-host and sets the is_co_host flag.
 */
export async function promoteParticipant(meeting_id: string, user_id: number, trx?: Knex.Transaction) {
  const query = (trx || db)('participants');
  return query.where({ meeting_id: meeting_id, user_id: user_id }).update({
    role: 'co_host',
    is_co_host: true,
    updated_at: db.fn.now()
  });
}

/**
 * Stores an annotation payload in the database.
 */
export async function storeAnnotation(data: { meeting_id: string; user_id: number; payload: any }) {
  const [annotation] = await db('annotations').insert({
    meeting_id: data.meeting_id,
    user_id: data.user_id,
    payload: data.payload,
  }).returning('*');
  
  return annotation;
}

/**
 * Creates a new recording record.
 */
export async function createRecording(data: { meeting_id: string; storage_path: string }) {
  const [recording] = await db('recordings').insert({
    meeting_id: data.meeting_id,
    storage_path: data.storage_path,
    status: 'processing'
  }).returning('*');
  
  return recording;
}

/**
 * Updates an existing recording's metadata (duration, size, status).
 */
export async function updateRecording(id: string, data: any) {
  return db('recordings').where({ id }).update({
    ...data,
    updated_at: db.fn.now()
  });
}

/**
 * Searches for meetings within a tenant by title or description.
 * When userId is provided, only returns meetings the user participated in.
 */
export async function searchMeetings(tenant_id: number, query: string, userId?: number) {
  const baseQuery = db('meetings')
    .where('meetings.tenant_id', tenant_id)
    .andWhere(function() {
      this.where('meetings.title', 'ilike', `%${query}%`)
          .orWhere('meetings.description', 'ilike', `%${query}%`);
    });

  if (userId) {
    baseQuery
      .join('participants', 'meetings.id', 'participants.meeting_id')
      .where('participants.user_id', userId);
  }

  return baseQuery
    .select('meetings.*')
    .orderBy('meetings.created_at', 'desc')
    .limit(10);
}

/**
 * Searches for recordings within a tenant by associated meeting title.
 * When userId is provided, only returns recordings from meetings the user participated in.
 */
export async function searchRecordings(tenant_id: number, query: string, userId?: number) {
  const baseQuery = db('recordings')
    .join('meetings', 'recordings.meeting_id', 'meetings.id')
    .where('meetings.tenant_id', tenant_id)
    .andWhere('meetings.title', 'ilike', `%${query}%`);

  if (userId) {
    baseQuery
      .join('participants', 'meetings.id', 'participants.meeting_id')
      .where('participants.user_id', userId);
  }

  return baseQuery
    .select('recordings.*', 'meetings.title as meeting_title')
    .orderBy('recordings.created_at', 'desc')
    .limit(10);
}
