import type { Knex } from 'knex';
import db from '../core/database.js';

export interface MeetingFeature {
  id: string;
  meeting_id: string;
  feature_key: string;
  is_enabled: boolean;
  settings: any;
  created_at: Date;
  updated_at: Date;
}

/**
 * Initializes a set of features for a new meeting.
 */
export async function initializeFeatures(meetingId: string, features: { key: string; enabled: boolean }[], trx?: Knex.Transaction) {
  const query = (trx || db)('meeting_features');
  const data = features.map(f => ({
    meeting_id: meetingId,
    feature_key: f.key,
    is_enabled: f.enabled,
    settings: {}
  }));
  
  return query.insert(data).returning('*');
}

/**
 * Lists all features for a meeting.
 */
export async function getMeetingFeatures(meetingId: string) {
  return db('meeting_features').where({ meeting_id: meetingId }).select('*');
}

/**
 * Updates a specific feature's state for a meeting.
 */
export async function updateFeatureState(meetingId: string, featureKey: string, isEnabled: boolean, settings?: any) {
  const updateData: any = { is_enabled: isEnabled, updated_at: db.fn.now() };
  if (settings) updateData.settings = settings;

  return db('meeting_features')
    .where({ meeting_id: meetingId, feature_key: featureKey })
    .update(updateData)
    .returning('*');
}

/**
 * Retrieves a single feature state for a meeting.
 */
export async function getFeature(meetingId: string, featureKey: string) {
  return db('meeting_features').where({ meeting_id: meetingId, feature_key: featureKey }).first();
}
