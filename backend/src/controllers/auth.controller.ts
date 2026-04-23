import type { NextFunction, Request, Response } from "express";
import { register, login, registerTenant as svcRegisterTenant } from "../services/auth.service.js";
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
 * This is used as a middleware check.
 */
export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json({
      success: true,
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
}