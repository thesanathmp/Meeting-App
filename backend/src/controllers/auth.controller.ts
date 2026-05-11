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

/**
 * Handles forgot password — generates a reset token and emails it.
 */
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import db from '../core/database.js';
import { sendPasswordResetEmail } from '../shared/utils/mailer.utils.js';

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body;
    if (!email) throw new Error('Email is required');

    const user = await userRepository.findUserByEmail(email);

    // Always return success to prevent email enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, a password reset link has been sent.',
      });
    }

    // Generate a secure random token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Save the token to the user record
    await db('users').where({ id: user.id }).update({
      reset_password_token: resetToken,
      reset_password_expires: resetExpires,
    });

    // Build the reset link
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;

    // Send the email
    await sendPasswordResetEmail(user.email, resetLink);

    res.status(200).json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles password reset — validates token and sets new password.
 */
export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, password } = req.body;
    if (!token || !password) throw new Error('Token and new password are required');

    if (password.length < 6) throw new Error('Password must be at least 6 characters');

    const user = await userRepository.findUserByResetToken(token);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token. Please request a new one.',
      });
    }

    // Hash the new password and clear the token
    const password_hash = await bcrypt.hash(password, 10);
    await userRepository.updateUserPassword(user.id, password_hash);

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    next(error);
  }
}