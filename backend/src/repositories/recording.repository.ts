import type { Knex } from 'knex';
import db from '../core/database.js';

export interface Recording {
  id: string;
  meeting_id: string;
  storage_path: string;
  duration_seconds: number | null;
  size_bytes: number | null;
  status: 'processing' | 'ready' | 'error' | 'deleted';
  created_at: Date;
  updated_at: Date;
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
 * Updates an existing recording's metadata.
 */
export async function updateRecording(id: string, data: Partial<Recording>) {
  return db('recordings').where({ id }).update({
    ...data,
    updated_at: db.fn.now()
  }).returning('*');
}

/**
 * Lists recordings for a meeting.
 */
export async function listByMeeting(meetingId: string) {
  return db('recordings').where({ meeting_id: meetingId }).orderBy('created_at', 'desc');
}

/**
 * Lists recordings for a tenant with pagination.
 */
export async function listByTenant(tenantId: number, page: number = 1, limit: number = 10) {
  const offset = (page - 1) * limit;

  const recordingsQuery = db('recordings')
    .join('meetings', 'recordings.meeting_id', 'meetings.id')
    .where('meetings.tenant_id', tenantId)
    .select('recordings.*')
    .orderBy('recordings.created_at', 'desc')
    .limit(limit)
    .offset(offset);

  const countQuery = db('recordings')
    .join('meetings', 'recordings.meeting_id', 'meetings.id')
    .where('meetings.tenant_id', tenantId)
    .count('recordings.id as total')
    .first();

  const [recordings, countData] = await Promise.all([recordingsQuery, countQuery]);

  return {
    recordings,
    total: parseInt(countData?.total as string) || 0
  };
}

/**
 * Retrieves a recording by ID.
 */
export async function getById(id: string) {
  return db('recordings').where({ id }).first();
}

/**
 * Deletes a recording record (soft delete or hard delete based on requirements, here hard delete).
 */
export async function deleteRecording(id: string) {
  return db('recordings').where({ id }).del();
}
