import type { Knex } from 'knex';
import db from '../core/database.js';

/**
 * --- Channels ---
 */

export async function createChannel(data: {
  tenant_id: number;
  name: string;
  description?: string;
  type?: 'tenant_wide' | 'context' | 'private';
  context_type?: string;
  context_id?: string;
  created_by: number;
}) {
  const [channel] = await db('channels').insert(data).returning('*');
  return channel;
}

export async function getChannelById(id: string) {
  return db('channels').where({ id }).first();
}

export async function listChannelsByTenant(tenantId: number) {
  return db('channels').where({ tenant_id: tenantId, is_archived: false }).orderBy('name', 'asc');
}

export async function findOrCreateChannelByContext(data: {
  tenant_id: number;
  name: string;
  context_type: string;
  context_id: string;
  created_by: number;
}, trx?: Knex.Transaction) {
  const query = (trx || db)('channels');
  let channel = await query.where({ 
    tenant_id: data.tenant_id, 
    context_type: data.context_type, 
    context_id: data.context_id 
  }).first();

  if (!channel) {
    [channel] = await query.insert({
      tenant_id: data.tenant_id,
      name: data.name,
      type: 'context',
      context_type: data.context_type,
      context_id: data.context_id,
      created_by: data.created_by
    }).returning('*');
  }

  return channel;
}

export async function updateChannel(id: string, data: any) {
  return db('channels').where({ id }).update({ ...data, updated_at: db.fn.now() }).returning('*');
}

export async function deleteChannel(id: string) {
  return db('channels').where({ id }).del();
}

/**
 * --- Channel Messages ---
 */

export async function createChannelMessage(data: {
  channel_id: string;
  sender_id: number;
  content: string;
  type?: string;
  parent_id?: string;
  metadata?: any;
}) {
  const [message] = await db('channel_messages').insert(data).returning('*');
  return message;
}

export async function listChannelMessages(channelId: string, limit: number = 50, offset: number = 0) {
  return db('channel_messages')
    .where({ channel_id: channelId, is_deleted: false })
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset(offset);
}

export async function deleteChannelMessage(id: string) {
  return db('channel_messages').where({ id }).update({ is_deleted: true, updated_at: db.fn.now() });
}

/**
 * --- Direct Messages ---
 */

export async function createDirectMessage(data: {
  tenant_id: number;
  sender_id: number;
  recipient_id: number;
  content: string;
  type?: string;
  metadata?: any;
}) {
  const [message] = await db('direct_messages').insert(data).returning('*');
  return message;
}

export async function listDirectMessages(tenantId: number, userA: number, userB: number, limit: number = 50, offset: number = 0) {
  return db('direct_messages')
    .where({ tenant_id: tenantId, is_deleted: false })
    .andWhere(function() {
      this.where({ sender_id: userA, recipient_id: userB })
          .orWhere({ sender_id: userB, recipient_id: userA });
    })
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset(offset);
}
