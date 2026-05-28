import type { Request, Response, NextFunction } from 'express';
import * as meetingService from '../services/meeting.service.js';
import { getIO } from '../services/socket.service.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';

/**
 * Handles the creation and scheduling of a new meeting.
 */
export async function scheduleMeeting(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const creator = req.user!;
    const result = await meetingService.createMeeting(req.body, creator);

    res.status(201).json({
      success: true,
      message: 'Meeting scheduled successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieves full details for a specific meeting, including participants.
 */
export async function getMeeting(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const result = await meetingService.getMeetingDetails(meeting_id);

    if (result.tenant_id !== req.user!.tenant_id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to this meeting.'
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates an existing meeting.
 */
export async function updateMeeting(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const tenant_id = req.user!.tenant_id;
    const result = await meetingService.updateMeeting(meeting_id, tenant_id, req.body);

    res.status(200).json({
      success: true,
      message: 'Meeting updated successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a meeting.
 */
export async function deleteMeeting(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const tenant_id = req.user!.tenant_id;
    await meetingService.deleteMeeting(meeting_id, tenant_id);

    res.status(200).json({
      success: true,
      message: 'Meeting deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles the secure joining of a session, returning an RTC token if authorized.
 */
export async function joinMeeting(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const { room_id } = req.body;
    const user = req.user!;
    const result = await meetingService.joinMeeting(meeting_id, user, room_id);

    res.status(200).json({
      success: true,
      message: 'Successfully joined meeting session.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles a participant leaving the meeting session.
 */
export async function leaveMeeting(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const user_id = req.user!.id;

    await meetingService.leaveMeeting(meeting_id, user_id);

    // Notify others in real-time
    try {
      const io = getIO();
      io.to(meeting_id).emit('user-left', { user_id, name: req.user!.name });
    } catch (e) {}

    res.status(200).json({
      success: true,
      message: 'Successfully left the meeting.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Promotes a participant to co-host.
 */
export async function promoteParticipant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const { user_id } = req.body;
    const requester_id = req.user!.id;

    if (!user_id) throw new Error('Target user_id is required.');

    await meetingService.promoteToCoHost(meeting_id, requester_id, parseInt(user_id as any));

    // Notify the room and the specifically promoted user
    try {
      const io = getIO();
      io.to(meeting_id).emit('role-updated', { user_id: parseInt(user_id as any), role: 'co_host' });
    } catch (e) {}

    res.status(200).json({
      success: true,
      message: 'Participant promoted to co-host successfully.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Lists meetings available to the current tenant with pagination.
 */
export async function listMeetings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const user_id = req.user!.id;
    const role = req.user!.role;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await meetingService.getAllMeetings(tenant_id, user_id, role, page, limit);

    res.status(200).json({
      success: true,
      data: {
        meetings: result.meetings,
        total: result.total,
        page,
        limit
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Lists meetings for a specific user with pagination.
 */
export async function listUserMeetings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user_id = parseInt(req.params.userId as string);
    if (!user_id) throw new Error('Valid user_id is required.');
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await meetingService.getUserMeetings(user_id, page, limit);

    res.status(200).json({
      success: true,
      data: {
        meetings: result.meetings,
        total: result.total,
        page,
        limit
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Initiates a recording session for a meeting.
 */
export async function startRecording(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const tenant_id = req.user!.tenant_id;

    const recording = await meetingService.startRecording(meeting_id, tenant_id);

    res.status(201).json({
      success: true,
      message: 'Recording started successfully.',
      data: recording,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Ends an active recording session and stores metadata.
 */
export async function stopRecording(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const recording_id = req.params.recordingId as string;
    const { duration, size } = req.body;

    await meetingService.stopRecording(recording_id, duration, size);

    res.status(200).json({
      success: true,
      message: 'Recording saved successfully.',
    });
  } catch (error) {
    next(error);
  }
}

// --- GUEST ACCESS CONTROLLERS ---

export async function createGuestLink(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const hours = typeof req.body.expires_in_hours === 'number' ? req.body.expires_in_hours : 24;
    const result = await meetingService.createGuestLink(req.params['id'] as string, req.user!, hours * 60);
    res.status(201).json({ success: true, data: result });
  } catch (error) { next(error); }
}

export async function inviteGuestViaEmail(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const { email, expires_in_minutes, expires_in_hours } = req.body;
    const user = req.user!;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ success: false, message: 'Valid email address is required' });
    }

    // 1. Get meeting details to confirm it exists and get the title
    const meeting = await meetingService.getMeetingDetails(meeting_id);
    if (!meeting || meeting.tenant_id !== user.tenant_id) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    // 2. Generate the secure guest link with custom expiry
    let expiryMinutes = 1440; // Default to 24 hours
    if (typeof expires_in_minutes === 'number') {
      expiryMinutes = expires_in_minutes;
    } else if (typeof expires_in_hours === 'number') {
      expiryMinutes = expires_in_hours * 60;
    }
    const guestLinkData = await meetingService.createGuestLink(meeting_id, user, expiryMinutes);

    // 3. Construct the full join URL
    const appUrl = process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const joinLink = `${appUrl}/sign-in?guest_token=${guestLinkData.token}`;

    // 4. Send the email
    const { sendGuestMeetingInvite } = await import('../shared/utils/mailer.utils.js');
    const result = await sendGuestMeetingInvite(email, user.name, meeting.title, joinLink);

    if (!result.success) {
      return res.status(500).json({ success: false, message: 'Failed to send invite email', error: result.error });
    }

    res.status(200).json({
      success: true,
      message: `Invitation sent to ${email}`,
    });
  } catch (error) {
    next(error);
  }
}

export async function revokeGuestLink(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await meetingService.revokeGuestLink(req.params['id'] as string, req.params['link_id'] as string, req.user!);
    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
}

export async function validateGuestLink(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await meetingService.validateGuestLink(req.params['token'] as string);
    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
}

export async function joinAsGuest(req: Request, res: Response, next: NextFunction) {
  try {
    const { name } = req.body;
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Display name is required' });
    }
    const result = await meetingService.joinAsGuest(req.params['token'] as string, name);
    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
}

export async function inviteParticipants(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.id as string;
    const { user_ids } = req.body;
    const user = req.user!;

    if (!user_ids || !Array.isArray(user_ids)) {
      return res.status(400).json({ success: false, message: 'user_ids must be an array' });
    }

    const results = await meetingService.inviteParticipants(meeting_id, user_ids, user.tenant_id, user.name);

    res.status(200).json({
      success: true,
      message: 'Invitations processed.',
      data: results
    });
  } catch (error) {
    next(error);
  }
}

