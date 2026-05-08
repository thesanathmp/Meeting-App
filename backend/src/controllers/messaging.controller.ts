import type { Response, NextFunction } from 'express';
import * as messagingRepo from '../repositories/messaging.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as notificationService from '../services/notification.service.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError, ForbiddenError } from '../shared/errors/app-error.js';
import { getIO } from '../services/socket.service.js';
import { generateRtcToken } from '../shared/utils/agora.utils.js';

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
    const meetingId = req.params['meetingId'] as string;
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

    // Parse @mentions and notify mentioned users
    const mentionPattern = /@([\w\s]+?)(?=\s|$|@|[.,!?])/g;
    const mentions: string[] = [];
    let match;
    while ((match = mentionPattern.exec(content)) !== null) {
      mentions.push(match[1].trim());
    }

    if (mentions.length > 0) {
      // Look up users by name within the same tenant
      const tenantUsersResult = await userRepo.listUsersByTenant(tenant_id);
      const tenantUsers = tenantUsersResult.users;
      const senderUser = tenantUsers.find((u: any) => u.id === user_id);
      const senderName = senderUser?.name || 'Someone';

      for (const mentionName of mentions) {
        const matchedUser = tenantUsers.find((u: any) =>
          u.name.toLowerCase() === mentionName.toLowerCase() && u.id !== user_id
        );
        if (matchedUser) {
          notificationService.notify(matchedUser.id, tenant_id, {
            title: `${senderName} mentioned you`,
            body: content.length > 100 ? content.substring(0, 100) + '...' : content,
            data: { event_type: 'chat_mention', channel_id, channel_name: channel.name, sender_name: senderName },
          }).catch(err => console.warn('Failed to send mention notification:', err));
        }
      }
    }

    try {
      const io = getIO();
      io.to(`tenant-${tenant_id}`).emit('new-channel-message', message);
    } catch (e) {
      console.warn('Socket emit failed for new-channel-message:', e);
    }

    res.status(201).json({
      success: true,
      data: message
    });
  } catch (error) {
    next(error);
  }
}

/**
 * --- Direct Messages ---
 */

export async function listDirectMessages(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const user_id = req.user!.id;
    const { recipient_id } = req.params;

    if (!recipient_id) {
      res.status(400).json({ success: false, message: 'recipient_id is required' });
      return;
    }

    const { limit, offset } = req.query;

    const messages = await messagingRepo.listDirectMessages(
      tenant_id,
      user_id,
      parseInt(recipient_id as string),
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

export async function sendDirectMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const sender_id = req.user!.id;
    const { recipient_id, content, type, metadata } = req.body;

    if (!recipient_id || !content) {
      throw new Error('recipient_id and content are required');
    }

    const message = await messagingRepo.createDirectMessage({
      tenant_id,
      sender_id,
      recipient_id: parseInt(recipient_id),
      content,
      type: type || 'text',
      metadata
    });

    // Notify recipient
    notificationService.notify(parseInt(recipient_id), tenant_id, {
      title: `New message from ${req.user!.name}`,
      body: content.length > 100 ? content.substring(0, 100) + '...' : content,
      data: { event_type: 'direct_message', sender_id, sender_name: req.user!.name },
    }).catch(err => console.warn('Failed to send DM notification:', err));

    try {
      const io = getIO();
      io.to(`user-${recipient_id}`).emit('new-direct-message', message);
      io.to(`user-${sender_id}`).emit('new-direct-message', message);
    } catch (e) {
      console.warn('Socket emit failed for new-direct-message:', e);
    }

    res.status(201).json({
      success: true,
      data: message
    });
  } catch (error) {
    next(error);
  }
}

/**
 * --- Audio Calls ---
 */

export async function generateCallToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { channel_id } = req.body;
    const user_id = req.user!.id;
    if (!channel_id) throw new Error('channel_id is required');

    const token = generateRtcToken(channel_id, Number(user_id), 'host');
    res.status(200).json({ success: true, data: { token } });
  } catch (error) {
    next(error);
  }
}
