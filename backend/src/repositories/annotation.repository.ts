import type { Knex } from 'knex';
import db from '../core/database.js';

export interface Annotation {
  id: string;
  meeting_id: string;
  user_id: number;
  payload: any;
  created_at: Date;
  updated_at: Date;
}

/**
 * Persists a new annotation to the database.
 */
export async function createAnnotation(data: { meeting_id: string; user_id: number; payload: any }) {
  const [annotation] = await db('annotations').insert({
    meeting_id: data.meeting_id,
    user_id: data.user_id,
    payload: data.payload,
  }).returning('*');
  
  return annotation;
}

/**
 * Lists all annotations for a specific meeting.
 */
export async function listByMeeting(meetingId: string) {
  return db('annotations').where({ meeting_id: meetingId }).orderBy('created_at', 'asc');
}

/**
 * Retrieves a specific annotation by ID.
 */
export async function getById(id: string) {
  return db('annotations').where({ id }).first();
}

/**
 * Deletes an annotation record.
 */
export async function deleteAnnotation(id: string) {
  return db('annotations').where({ id }).del();
}
