import type { Response, NextFunction } from 'express';
import * as breakoutService from '../services/breakout.service.js';
import { getIO } from '../services/socket.service.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';

/**
 * Handles automatic random distribution of participants into breakout rooms.
 */
export async function randomSplit(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { meeting_id, room_count } = req.body;
    if (!meeting_id || !room_count) throw new Error('meeting_id and room_count are required');

    const result = await breakoutService.randomSplit(meeting_id, room_count);

    // Broadcast the new assignments to all participants in the meeting room
    try {
      const io = getIO();
      io.to(meeting_id).emit('breakout-rooms-started', { assignments: result.assignments });
    } catch (socketError) {
      console.warn('Socket notification failed, but DB update succeeded:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Participants split into ${room_count} rooms.`,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Manually reassigns a participant to a specific breakout room.
 */
export async function manualAssign(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { meeting_id, user_id, room_id } = req.body;
    if (!meeting_id || !user_id) throw new Error('meeting_id and user_id are required');

    const uId = parseInt(user_id as any);
    await breakoutService.assignParticipantManually(meeting_id, uId, room_id);

    // Notify the room of the change
    try {
      const io = getIO();
      io.to(meeting_id).emit('participant-moved', { user_id: uId, room_id: room_id });
    } catch (e) {}

    res.status(200).json({
      success: true,
      message: room_id ? 'User moved to breakout room.' : 'User moved back to main room.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Specifically assigns a co-host to a breakout room.
 */
export async function assignRoomLead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { meeting_id, user_id, room_id } = req.body;
    if (!meeting_id || !user_id || !room_id) throw new Error('meeting_id, user_id, and room_id are required');

    const uId = parseInt(user_id as any);
    await breakoutService.assignCoHostToRoom(meeting_id, uId, room_id);

    res.status(200).json({
      success: true,
      message: 'Co-host assigned to breakout room leads.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Gets the current distribution of users across all rooms.
 */
export async function getBreakoutState(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = (req.params.meeting_id || req.params.id) as string;
    if (!meeting_id) throw new Error('meeting_id parameter is required');

    const state = await breakoutService.getBreakoutState(meeting_id);

    res.status(200).json({
      success: true,
      data: state
    });
  } catch (error) {
    next(error);
  }
}
/**
 * Closes all breakout rooms and returns participants to main room.
 */
export async function closeBreakoutRooms(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { meeting_id } = req.body;
    if (!meeting_id) throw new Error('meeting_id is required');

    await breakoutService.closeBreakoutRooms(meeting_id);

    // Notify all participants in the meeting room
    try {
      const io = getIO();
      io.to(meeting_id).emit('breakout-rooms-ended');
    } catch (socketError) {
      console.warn('Socket notification failed, but DB update succeeded:', socketError);
    }

    res.status(200).json({
      success: true,
      message: 'All breakout rooms have been closed.'
    });
  } catch (error) {
    next(error);
  }
}
