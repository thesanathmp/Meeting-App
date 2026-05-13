import type { Knex } from 'knex';
import db from '../core/database.js';

/**
 * Creates a new breakout room.
 */
export async function createBreakoutRoom(data: {
  parent_meeting_id: string;
  title: string;
  room_index: number;
}, trx?: Knex.Transaction) {
  const query = (trx || db)('breakout_rooms');
  const [room] = await query.insert(data).returning('*');
  return room;
}

/**
 * Assigns a participant to a specific breakout room.
 */
export async function updateParticipantRoom(meeting_id: string, user_id: number, room_id: string | null, trx?: Knex.Transaction) {
  const query = (trx || db)('participants');
  return query.where({ meeting_id: meeting_id, user_id: user_id }).update({ breakout_room_id: room_id });
}

/**
 * Retrieves all breakout rooms for a meeting.
 */
export async function getBreakoutRoomsByMeeting(meeting_id: string) {
  return db('breakout_rooms')
    .where({ parent_meeting_id: meeting_id })
    .whereNot({ status: 'ended' })
    .orderBy('room_index', 'asc');
}

/**
 * Clears all breakout rooms for a meeting.
 */
export async function deleteBreakoutRooms(meeting_id: string, trx?: Knex.Transaction) {
  // Clear all participant room assignments first to avoid FK constraint issues
  await (trx || db)('participants').where({ meeting_id }).update({ breakout_room_id: null });
  // Then delete the rooms
  return (trx || db)('breakout_rooms').where({ parent_meeting_id: meeting_id }).del();
}

/**
 * Retrieves a specific breakout room by ID.
 */
export async function getBreakoutRoomById(id: string) {
  return db('breakout_rooms').where({ id }).first();
}

/**
 * Returns all participants in a meeting to the main room.
 */
export async function returnAllToMainRoom(meeting_id: string, trx?: Knex.Transaction) {
  const query = (trx || db)('participants');
  return query.where({ meeting_id: meeting_id }).update({ breakout_room_id: null });
}

/**
 * Marks all breakout rooms for a meeting as ended.
 */
export async function endAllBreakoutRooms(meeting_id: string, trx?: Knex.Transaction) {
  const query = (trx || db)('breakout_rooms');
  return query.where({ parent_meeting_id: meeting_id }).update({ 
    status: 'ended',
    updated_at: db.fn.now() 
  });
}
