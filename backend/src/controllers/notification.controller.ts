import type { Response, NextFunction } from 'express';
import * as notificationService from '../services/notification.service.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError } from '../shared/errors/app-error.js';

/**
 * Lists notifications for the authenticated user (paginated).
 */
export async function listNotifications(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const tenantId = req.user!.tenant_id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await notificationService.getUserNotifications(userId, tenantId, page, limit);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns the unread notification count for the authenticated user.
 */
export async function getUnreadCount(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const tenantId = req.user!.tenant_id;

    const count = await notificationService.getUnreadCount(userId, tenantId);

    res.status(200).json({
      success: true,
      data: { count },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Marks a single notification as read.
 */
export async function markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const notificationId = req.params.id as string;

    const updated = await notificationService.markRead(notificationId, userId);
    if (!updated) throw new NotFoundError('Notification not found');

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Marks all notifications as read for the authenticated user.
 */
export async function markAllAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const tenantId = req.user!.tenant_id;

    const count = await notificationService.markAllRead(userId, tenantId);

    res.status(200).json({
      success: true,
      message: `${count} notifications marked as read`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a single notification.
 */
export async function deleteNotification(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const notificationId = req.params.id as string;

    const deleted = await notificationService.deleteNotification(notificationId, userId);
    if (!deleted) throw new NotFoundError('Notification not found');

    res.status(200).json({
      success: true,
      message: 'Notification deleted',
    });
  } catch (error) {
    next(error);
  }
}
