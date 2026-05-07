import type { Response, NextFunction } from 'express';
import * as recordingRepo from '../repositories/recording.repository.js';
import * as notificationService from '../services/notification.service.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError, ForbiddenError } from '../shared/errors/app-error.js';
import * as meetingRepo from '../repositories/meeting.repository.js';

/**
 * Lists recordings available to the current user (tenant scope).
 */
/**
 * Lists recordings available to the current user (tenant scope) with pagination.
 */
export async function listRecords(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await recordingRepo.listByTenant(tenant_id, page, limit);

    res.status(200).json({
      success: true,
      data: {
        recordings: result.recordings,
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
 * Retrieves a specific recording by ID, enforcing tenant isolation.
 */
export async function getRecord(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const tenant_id = req.user!.tenant_id;

    const recording = await recordingRepo.getById(id);
    if (!recording) throw new NotFoundError('Recording not found');

    const meeting = await meetingRepo.findMeetingById(recording.meeting_id);
    if (!meeting || meeting.tenant_id !== tenant_id) {
      throw new ForbiddenError('Unauthorized access to this recording');
    }

    res.status(200).json({
      success: true,
      data: recording
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a recording.
 */
export async function deleteRecord(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const tenant_id = req.user!.tenant_id;

    const recording = await recordingRepo.getById(id);
    if (!recording) throw new NotFoundError('Recording not found');

    const meeting = await meetingRepo.findMeetingById(recording.meeting_id);
    if (!meeting || meeting.tenant_id !== tenant_id) {
      throw new ForbiddenError('Unauthorized access to delete this recording');
    }

    await recordingRepo.deleteRecording(id);

    res.status(200).json({
      success: true,
      message: 'Recording deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}
