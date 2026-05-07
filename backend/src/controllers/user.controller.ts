import type { Response, NextFunction } from 'express';
import * as userService from '../services/user.service.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';

/**
 * Creates a new member for the current tenant.
 */
export async function createMember(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const user = await userService.createTenantUser(tenant_id, req.body);

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Lists members of the current tenant with pagination.
 */
export async function listMembers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await userService.getTenantUsers(tenant_id, page, limit);

    res.status(200).json({
      success: true,
      data: {
        members: result.users,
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
 * Updates a member's details within the current tenant.
 */
export async function updateMember(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const userId = parseInt(req.params.id as string);
    if (isNaN(userId)) throw new Error('Invalid user ID');

    const user = await userService.updateTenantUser(tenant_id, userId, req.body);

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a member from the current tenant.
 */
export async function deleteMember(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const userId = parseInt(req.params.id as string);
    if (isNaN(userId)) throw new Error('Invalid user ID');

    const requesterId = req.user!.id;

    await userService.deleteTenantUser(tenant_id, userId, requesterId);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates the current user's profile.
 */
export async function updateMyProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const userId = req.user!.id;

    const user = await userService.updateMyProfile(tenant_id, userId, req.body);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Changes the current user's password.
 */
export async function changeMyPassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const userId = req.user!.id;
    const { current_password, new_password } = req.body;

    await userService.changeMyPassword(tenant_id, userId, current_password, new_password);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
}

import { uploadAvatarToCloudinary } from '../shared/utils/cloudinary.js';

/**
 * Uploads an avatar and updates the user's profile.
 */
export async function updateMyAvatar(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const userId = req.user!.id;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    // Upload to Cloudinary
    const avatarUrl = await uploadAvatarToCloudinary(req.file.buffer, req.file.originalname);

    // Update user profile
    const user = await userService.updateMyProfile(tenant_id, userId, { avatar_url: avatarUrl });

    res.status(200).json({
      success: true,
      message: 'Avatar updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}
