import type { NextFunction, Request, Response } from "express";
import { register, login, registerTenant as svcRegisterTenant } from "../services/auth.service.js";
import * as auditRepo from "../repositories/audit.repository.js";
import type { AuthenticatedRequest } from "../shared/types/auth.types.js";

/**
 * Handles user registration within an existing tenant.
 */
export async function registerUser(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await register(req.body);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles new tenant registration (Company + Admin).
 */
export async function registerTenant(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await svcRegisterTenant(req.body);

    res.status(201).json({
      success: true,
      message: 'Tenant and Administrator created successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles user login.
 */
export async function loginUser(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await login(req.body);

    await auditRepo.logAction({
      actor_id: result.user.id,
      action: auditRepo.AuditActions.USER_LOGIN,
      metadata: { ip: req.ip, user_agent: req.get('user-agent') }
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns the currently authenticated user's profile.
 * This fetches the latest user record from the database to ensure
 * updated fields (like avatar_url) are reflected correctly.
 */
import * as userRepository from '../repositories/user.repository.js';

export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new Error('Not authenticated');
    
    const latestUser = await userRepository.findUserById(req.user.id, req.user.tenant_id);
    
    if (!latestUser) throw new Error('User not found');

    // Make sure we strip password_hash just in case it exists
    delete latestUser.password_hash;

    res.status(200).json({
      success: true,
      data: {
        user: latestUser,
      },
    });
  } catch (error) {
    next(error);
  }
}