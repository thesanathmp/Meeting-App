import type { Knex } from 'knex';
import db from '../core/database.js';

export async function createGuestInvite(data: { meeting_id: string, token: string, created_by: number, expires_at: Date }) {
  const [invite] = await db('guest_invites').insert({
    meeting_id: data.meeting_id,
    token_hash: data.token, // Store raw token for simplicity in MVP
    created_by: data.created_by,
    expires_at: data.expires_at
  }).returning('*');
  return invite;
}

export async function getGuestInviteByToken(token: string) {
  return db('guest_invites').where({ token_hash: token }).first();
}

export async function revokeGuestInvite(id: string) {
  const [invite] = await db('guest_invites')
    .where({ id })
    .update({ revoked_at: new Date() })
    .returning('*');
  return invite;
}

export async function markInviteAsUsed(id: string) {
  const [invite] = await db('guest_invites')
    .where({ id })
    .update({ used_at: new Date() })
    .returning('*');
  return invite;
}
