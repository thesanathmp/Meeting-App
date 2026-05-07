import * as notificationRepo from '../repositories/notification.repository.js';
import type { CreateNotificationData } from '../repositories/notification.repository.js';

// Lazy import to avoid circular dependency with socket initialization
let _getIO: (() => import('socket.io').Server) | null = null;
async function getIO() {
  if (!_getIO) {
    const mod = await import('./socket.service.js');
    _getIO = mod.getIO;
  }
  return _getIO();
}

/**
 * Creates a notification for a single user, persists to DB, and emits via socket.
 */
export async function notify(
  userId: number,
  tenantId: number,
  payload: { title: string; body?: string; data?: Record<string, any>; type?: 'email' | 'in_app' | 'push' }
) {
  const notification = await notificationRepo.createNotification({
    tenant_id: tenantId,
    user_id: userId,
    type: payload.type || 'in_app',
    title: payload.title,
    body: payload.body,
    data: payload.data,
  });

  // Emit real-time event to the user's personal notification room
  try {
    const io = await getIO();
    io.to(`user-${userId}`).emit('new-notification', notification);
  } catch (e) {
    // Socket may not be initialized in tests or CLI scripts
    console.warn('Socket emit skipped for notification:', e);
  }

  return notification;
}

/**
 * Creates notifications for multiple users at once.
 */
export async function notifyMany(
  userIds: number[],
  tenantId: number,
  payload: { title: string; body?: string; data?: Record<string, any>; type?: 'email' | 'in_app' | 'push' }
) {
  const uniqueUserIds = Array.from(new Set(userIds));
  const items: CreateNotificationData[] = uniqueUserIds.map(userId => ({
    tenant_id: tenantId,
    user_id: userId,
    type: payload.type || 'in_app',
    title: payload.title,
    body: payload.body,
    data: payload.data,
  }));

  const notifications = await notificationRepo.createManyNotifications(items);

  // Emit real-time event to each user's personal room
  try {
    const io = await getIO();
    for (const notif of notifications) {
      io.to(`user-${notif.user_id}`).emit('new-notification', notif);
    }
  } catch (e) {
    console.warn('Socket emit skipped for bulk notifications:', e);
  }

  return notifications;
}

/**
 * Retrieves paginated notifications for a user.
 */
export async function getUserNotifications(userId: number, tenantId: number, page = 1, limit = 20) {
  return notificationRepo.getByUserId(userId, tenantId, page, limit);
}

/**
 * Gets the unread count for a user.
 */
export async function getUnreadCount(userId: number, tenantId: number) {
  return notificationRepo.getUnreadCount(userId, tenantId);
}

/**
 * Marks a single notification as read.
 */
export async function markRead(notificationId: string, userId: number) {
  return notificationRepo.markAsRead(notificationId, userId);
}

/**
 * Marks all notifications as read for a user.
 */
export async function markAllRead(userId: number, tenantId: number) {
  return notificationRepo.markAllAsRead(userId, tenantId);
}

/**
 * Deletes a single notification.
 */
export async function deleteNotification(notificationId: string, userId: number) {
  return notificationRepo.deleteNotification(notificationId, userId);
}

/**
 * Purges notifications older than 30 days. 
 * Called periodically via a cleanup schedule or admin action.
 */
export async function cleanupOldNotifications() {
  const deleted = await notificationRepo.purgeOldNotifications(30);
  console.log(`🧹 Purged ${deleted} expired notifications`);
  return deleted;
}
