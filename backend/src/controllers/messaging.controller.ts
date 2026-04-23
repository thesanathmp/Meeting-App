import type { Response, NextFunction } from 'express';
import * as messagingRepo from '../repositories/messaging.repository.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError, ForbiddenError } from '../shared/errors/app-error.js';

/**
 * --- Channels ---
 */

export async function listChannels(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const channels = await messagingRepo.listChannelsByTenant(tenant_id);

    res.status(200).json({
      success: true,
      data: channels
    });
  } catch (error) {
    next(error);
  }
}

export async function createChannel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const user_id = req.user!.id;
    const { name, description, type } = req.body;

    if (!name) throw new Error('Channel name is required');

    const channel = await messagingRepo.createChannel({
      tenant_id: tenant_id,
      name,
      description,
      type: type || 'tenant_wide',
      created_by: user_id
    });

    res.status(201).json({
      success: true,
      message: 'Channel created successfully',
      data: channel
    });
  } catch (error) {
    next(error);
  }
}

export async function getMeetingChannel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const meetingId = req.params.meetingId as string;
    const user_id = req.user!.id;
    const tenant_id = req.user!.tenant_id;

    const channel = await messagingRepo.findOrCreateChannelByContext({
      tenant_id,
      name: `Meeting Chat`,
      context_type: 'meeting',
      context_id: meetingId,
      created_by: user_id
    });

    res.status(200).json({
      success: true,
      data: channel
    });
  } catch (error) {
    next(error);
  }
}

/**
 * --- Messages ---
 */

export async function listChannelMessages(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const channel_id = req.params.channel_id as string;
    if (!channel_id) {
      res.status(400).json({ success: false, message: 'channel_id is required' });
      return;
    }

    const { limit, offset } = req.query;
    const tenant_id = req.user!.tenant_id;

    const channel = await messagingRepo.getChannelById(channel_id);
    if (!channel || channel.tenant_id !== tenant_id) {
      throw new ForbiddenError('Unauthorized access to this channel');
    }

    const messages = await messagingRepo.listChannelMessages(
      channel_id,
      limit ? parseInt(limit as string) : 50,
      offset ? parseInt(offset as string) : 0
    );

    res.status(200).json({
      success: true,
      data: messages
    });
  } catch (error) {
    next(error);
  }
}

export async function sendMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { channel_id, content, type, parent_id, metadata } = req.body;
    const user_id = req.user!.id;
    const tenant_id = req.user!.tenant_id;

    const channel = await messagingRepo.getChannelById(channel_id);
    if (!channel || channel.tenant_id !== tenant_id) {
      throw new ForbiddenError('Unauthorized access to this channel');
    }

    const message = await messagingRepo.createChannelMessage({
      channel_id,
      sender_id: user_id,
      content,
      type: type || 'text',
      parent_id,
      metadata
    });

    res.status(201).json({
      success: true,
      data: message
    });
  } catch (error) {
    next(error);
  }
}
