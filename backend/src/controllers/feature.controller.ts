import type { Response, NextFunction } from 'express';
import * as featureRepo from '../repositories/feature.repository.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError } from '../shared/errors/app-error.js';

/**
 * Lists all active features and their states for a specific meeting.
 */
export async function listMeetingFeatures(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meetingId = req.params.meetingId as string;
    const features = await featureRepo.getMeetingFeatures(meetingId);

    res.status(200).json({
      success: true,
      data: features
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Toggles a meeting feature ON or OFF.
 */
export async function toggleFeature(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meetingId = req.params.meetingId as string;
    const featureKey = req.params.featureKey as string;
    const { isEnabled, settings } = req.body;

    const [updated] = await featureRepo.updateFeatureState(meetingId, featureKey, isEnabled, settings);

    if (!updated) {
      throw new NotFoundError(`Feature "${featureKey}" not found for meeting ${meetingId}`);
    }

    res.status(200).json({
      success: true,
      message: `Feature ${featureKey} has been ${isEnabled ? 'enabled' : 'disabled'} for this meeting.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}
