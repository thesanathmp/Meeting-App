import db from '../core/database.js';
import * as breakoutRepo from '../repositories/breakout.repository.js';
import * as meetingRepo from '../repositories/meeting.repository.js';

/**
 * Automatically splits meeting participants into a specified number of breakout rooms.
 * Distributes users randomly and ensures a balanced split.
 */
export async function randomSplit(meetingId: string, roomCount: number) {
  const allParticipants = await meetingRepo.getMeetingParticipants(meetingId);
  
  // Only include participants who are actually connected (have a socket connection_id)
  // AND filter out the main Host from being moved to a breakout room automatically
  const assignable = allParticipants.filter(p => p.role !== 'host' && p.connection_id);
  
  if (assignable.length === 0) {
    throw new Error('No connected participants available to split into breakout rooms.');
  }

  // Cannot create more rooms than participants (would leave empty rooms)
  if (roomCount > assignable.length) {
    throw new Error(`Cannot create ${roomCount} rooms with only ${assignable.length} participant(s). Each room needs at least 1 person.`);
  }

  if (roomCount < 2) {
    throw new Error('You need at least 2 breakout rooms.');
  }

  // Enforce Plan-based limit
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting) throw new Error('Meeting not found');

  const maxRooms = meeting.max_breakout_rooms || 0;
  if (roomCount > maxRooms) {
    throw new Error(`Your current plan allows a maximum of ${maxRooms} breakout rooms.`);
  }

  return await db.transaction(async (trx) => {
    // 1. Clear existing breakout rooms for this meeting
    await breakoutRepo.deleteBreakoutRooms(meetingId, trx);
    
    // 2. Create the target number of rooms
    const rooms = [];
    for (let i = 0; i < roomCount; i++) {
      const room = await breakoutRepo.createBreakoutRoom({
        parent_meeting_id: meetingId,
        title: `Breakout Room ${i + 1}`,
        room_index: i
      }, trx);
      rooms.push(room);
    }
    
    // 3. Shuffle participants and assign them sequentially to rooms (Round Robin)
    const shuffled = [...assignable].sort(() => Math.random() - 0.5);
    const assignments = [];
    
    for (let i = 0; i < shuffled.length; i++) {
      const room = rooms[i % roomCount];
      await breakoutRepo.updateParticipantRoom(meetingId, shuffled[i].user_id, room.id, trx);
      assignments.push({ 
        user_id: shuffled[i].user_id, 
        name: shuffled[i].name,
        room_id: room.id, 
        room_title: room.title 
      });
    }
    
    // Audit Log the breakout split
    await meetingRepo.logMeetingAction({
      user_id: 0, // System or current host? For now 0 as it's triggered by host
      meeting_id: meetingId,
      action_type: 'BREAKOUT_STARTED',
      description: `Breakout rooms started with ${roomCount} rooms.`
    }, trx);

    return { rooms, assignments };
  });
}

/**
 * Manually assigns a specific participant to a breakout room.
 */
export async function assignParticipantManually(meetingId: string, userId: number, roomId: string | null) {
  if (roomId) {
    const room = await breakoutRepo.getBreakoutRoomById(roomId);
    if (!room || room.parent_meeting_id !== meetingId) {
      throw new Error('Invalid breakout room for this meeting.');
    }
  }

  await breakoutRepo.updateParticipantRoom(meetingId, userId, roomId);

  await meetingRepo.logMeetingAction({
    user_id: userId, // The user moving? Or the host?
    meeting_id: meetingId,
    action_type: roomId ? 'BREAKOUT_ROOM_JOINED' : 'BREAKOUT_ROOM_LEFT',
    description: roomId ? `User ${userId} moved to breakout room ${roomId}` : `User ${userId} returned to main room`
  });

  return true;
}

/**
 * Assigns a co-host to oversee a specific breakout room.
 */
export async function assignCoHostToRoom(meetingId: string, userId: number, roomId: string) {
  const participant = await db('participants').where({ meeting_id: meetingId, user_id: userId }).first();
  if (!participant || (participant.role !== 'host' && participant.role !== 'co_host' && !participant.is_co_host)) {
    throw new Error('User must have host or co-host role to be assigned as a room lead.');
  }

  return assignParticipantManually(meetingId, userId, roomId);
}

/**
 * Returns all rooms and their current members for a meeting.
 */
export async function getBreakoutState(meetingId: string) {
  const rooms = await breakoutRepo.getBreakoutRoomsByMeeting(meetingId);
  const participants = await meetingRepo.getMeetingParticipants(meetingId);
  
  // Only show participants who are actually connected
  const connectedParticipants = participants.filter(p => p.connection_id);
  
  return rooms.map(room => ({
    ...room,
    members: connectedParticipants.filter(p => p.breakout_room_id === room.id)
  }));
}
/**
 * Terminates all breakout rooms for a meeting and returns everyone to the main room.
 */
export async function closeBreakoutRooms(meetingId: string) {
  return await db.transaction(async (trx) => {
    // 1. Move everyone back to main room
    await breakoutRepo.returnAllToMainRoom(meetingId, trx);
    
    // 2. Mark all breakout rooms as ended
    await breakoutRepo.endAllBreakoutRooms(meetingId, trx);
    
    // 3. Log the action
    await meetingRepo.logMeetingAction({
      user_id: 0, // System/Host action
      meeting_id: meetingId,
      action_type: 'BREAKOUT_ENDED',
      description: 'All breakout rooms closed. participants returned to main room.'
    }, trx);

    return true;
  });
}
