import type { Response, NextFunction } from 'express';
import * as planRepository from '../repositories/plan.repository.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { BadRequestError, ConflictError } from '../shared/errors/app-error.js';

/**
 * Controller to handle creation of new subscription plans.
 */
export async function createPlan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { name, display_name } = req.body;

    if (!name || !display_name) {
      throw new BadRequestError('Plan name and display_name are required');
    }

    const existingPlan = await planRepository.getPlanByName(name);
    if (existingPlan) {
      throw new ConflictError(`Plan with name "${name}" already exists`);
    }

    const plan = await planRepository.createPlan(req.body);

    res.status(201).json({
      success: true,
      message: 'Plan created successfully',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller to list all available subscription plans.
 */
export async function listPlans(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const plans = await planRepository.getAllPlans();

    res.status(200).json({
      success: true,
      data: plans,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller to update an existing subscription plan.
 */
export async function updatePlan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const planId = parseInt(id);

    if (isNaN(planId)) {
      throw new BadRequestError('Invalid plan ID');
    }

    const plan = await planRepository.updatePlan(planId, req.body);

    res.status(200).json({
      success: true,
      message: 'Plan updated successfully',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller to delete a subscription plan.
 */
export async function deletePlan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const planId = parseInt(id);

    if (isNaN(planId)) {
      throw new BadRequestError('Invalid plan ID');
    }

    await planRepository.deletePlan(planId);

    res.status(200).json({
      success: true,
      message: 'Plan deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}
