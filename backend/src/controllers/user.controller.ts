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
 * Lists all members of the current tenant.
 */
export async function listMembers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const users = await userService.getTenantUsers(tenant_id);

    res.status(200).json({
      success: true,
      data: users,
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
