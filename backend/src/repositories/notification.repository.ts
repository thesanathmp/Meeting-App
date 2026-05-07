import db from "../core/database.js";

export interface CreateNotificationData {
  tenant_id: number;
  user_id: number;
  type?: 'email' | 'in_app' | 'push';
  title: string;
  body?: string;
  data?: Record<string, any>;
}

/**
 * Creates a single notification record.
 */
export async function createNotification(data: CreateNotificationData) {
  const [notification] = await db('notifications')
    .insert({
      tenant_id: data.tenant_id,
      user_id: data.user_id,
      type: data.type || 'in_app',
      title: data.title,
      body: data.body || null,
      data: JSON.stringify(data.data || {}),
    })
    .returning('*');
  return notification;
}

/**
 * Bulk-creates notifications for multiple users.
 */
export async function createManyNotifications(items: CreateNotificationData[]) {
  const rows = items.map(item => ({
    tenant_id: item.tenant_id,
    user_id: item.user_id,
    type: item.type || 'in_app',
    title: item.title,
    body: item.body || null,
    data: JSON.stringify(item.data || {}),
  }));
  return db('notifications').insert(rows).returning('*');
}

/**
 * Retrieves paginated notifications for a specific user.
 */
export async function getByUserId(
  userId: number,
  tenantId: number,
  page: number = 1,
  limit: number = 20
) {
  const offset = (page - 1) * limit;
  const notifications = await db('notifications')
    .where({ user_id: userId, tenant_id: tenantId })
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db('notifications')
    .where({ user_id: userId, tenant_id: tenantId })
    .count('id as count');

  return {
    notifications,
    total: Number(count),
    page,
    limit,
  };
}

/**
 * Gets the count of unread notifications for a user.
 */
export async function getUnreadCount(userId: number, tenantId: number) {
  const [{ count }] = await db('notifications')
    .where({ user_id: userId, tenant_id: tenantId })
    .whereNull('read_at')
    .count('id as count');
  return Number(count);
}

/**
 * Marks a single notification as read.
 */
export async function markAsRead(notificationId: string, userId: number) {
  const [updated] = await db('notifications')
    .where({ id: notificationId, user_id: userId })
    .update({ read_at: db.fn.now() })
    .returning('*');
  return updated;
}

/**
 * Marks all notifications as read for a user within a tenant.
 */
export async function markAllAsRead(userId: number, tenantId: number) {
  const count = await db('notifications')
    .where({ user_id: userId, tenant_id: tenantId })
    .whereNull('read_at')
    .update({ read_at: db.fn.now() });
  return count;
}

/**
 * Deletes a single notification.
 */
export async function deleteNotification(notificationId: string, userId: number) {
  return db('notifications')
    .where({ id: notificationId, user_id: userId })
    .del();
}

/**
 * Purges notifications older than the specified number of days.
 * Intended to be called by a scheduled cleanup job.
 */
export async function purgeOldNotifications(days: number = 30) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return db('notifications')
    .where('created_at', '<', cutoff)
    .del();
}
