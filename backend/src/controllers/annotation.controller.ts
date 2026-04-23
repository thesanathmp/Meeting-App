import type { Response, NextFunction } from 'express';
import * as annotationRepo from '../repositories/annotation.repository.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError, ForbiddenError } from '../shared/errors/app-error.js';
import * as meetingRepo from '../repositories/meeting.repository.js';

/**
 * Lists all annotations for a specific meeting.
 */
export async function listAnnotations(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meeting_id = req.params.meetingId as string;
    const tenant_id = req.user!.tenant_id;

    const meeting = await meetingRepo.findMeetingById(meeting_id);
    if (!meeting || meeting.tenant_id !== tenant_id) {
      throw new ForbiddenError('Unauthorized access to annotations for this meeting');
    }

    const annotations = await annotationRepo.listByMeeting(meeting_id);

    res.status(200).json({
      success: true,
      data: annotations
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Persists a new annotation.
 */
export async function createAnnotation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { meeting_id, payload } = req.body;
    const user_id = req.user!.id;
    const tenant_id = req.user!.tenant_id;

    if (!meeting_id || !payload) throw new Error('meeting_id and payload are required');

    const meeting = await meetingRepo.findMeetingById(meeting_id);
    if (!meeting || meeting.tenant_id !== tenant_id) {
      throw new ForbiddenError('Unauthorized access to create annotations for this meeting');
    }

    const annotation = await annotationRepo.createAnnotation({
      meeting_id,
      user_id,
      payload
    });

    res.status(201).json({
      success: true,
      message: 'Annotation saved successfully',
      data: annotation
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes an annotation.
 */
export async function deleteAnnotation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const user_id = req.user!.id;
    const tenant_id = req.user!.tenant_id;

    const annotation = await annotationRepo.getById(id);
    if (!annotation) throw new NotFoundError('Annotation not found');

    const meeting = await meetingRepo.findMeetingById(annotation.meeting_id);
    if (!meeting || meeting.tenant_id !== tenant_id) {
      throw new ForbiddenError('Unauthorized access to delete this annotation');
    }

    if (annotation.user_id !== user_id && meeting.host_id !== user_id) {
      throw new ForbiddenError('Only the author or host can delete this annotation.');
    }

    await annotationRepo.deleteAnnotation(id);

    res.status(200).json({
      success: true,
      message: 'Annotation deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}
