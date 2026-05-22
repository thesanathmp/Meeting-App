import type { Response, NextFunction } from 'express';
import * as tenantRepo from '../repositories/tenant.repository.js';
import * as auditRepo from '../repositories/audit.repository.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../shared/errors/app-error.js';
import { env } from '../core/env.js';

/**
 * Retrieves the current user's organization (Tenant) info.
 */
export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenantId = req.user?.tenant_id;
    if (!tenantId) throw new ForbiddenError('No organization associated with this user');

    const tenant = await tenantRepo.getTenantWithPlan(tenantId);
    
    // If tenant is missing, only allow Superadmin to proceed with partial data
    if (!tenant && req.user?.role !== 'superadmin') {
      throw new NotFoundError('Organization not found');
    }

    res.status(200).json({
      success: true,
      data: tenant || { name: 'System (Orphaned)', slug: 'system', role: 'superadmin' }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Lists all tenants (Superadmin only).
 */
export async function listTenants(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenants = await tenantRepo.listAllTenants();

    res.status(200).json({
      success: true,
      data: tenants
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieves a single tenant by ID.
 */
export async function getTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id as string);
    const tenant = await tenantRepo.getTenantById(id);
    
    if (!tenant) throw new NotFoundError('Tenant not found');

    res.status(200).json({
      success: true,
      data: tenant
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Creates a new tenant.
 */
export async function createTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { name, slug, plan_id, region } = req.body;
    if (!name || !slug) throw new BadRequestError('Name and slug are required');

    const existing = await tenantRepo.getTenantBySlug(slug);
    if (existing) throw new BadRequestError('Slug is already in use');

    const tenant = await tenantRepo.createTenant({ name, slug, plan_id, region });

    await auditRepo.logAction({
      actor_id: req.user?.id,
      action: auditRepo.AuditActions.TENANT_CREATED,
      metadata: { tenant_id: tenant.id, name: tenant.name, slug: tenant.slug }
    });

    res.status(201).json({
      success: true,
      message: 'Tenant created successfully',
      data: tenant
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates an existing tenant.
 */
export async function updateTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id as string);
    const tenant = await tenantRepo.updateTenant(id, req.body);

    if (!tenant) throw new NotFoundError('Tenant not found');

    res.status(200).json({
      success: true,
      message: 'Tenant updated successfully',
      data: tenant
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Deletes a tenant.
 */
export async function deleteTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id as string);
    console.log(`[TenantController] Attempting to delete tenant with ID: ${id}`);
    if (isNaN(id)) throw new BadRequestError('Invalid tenant ID');

    // Prevent superadmin from accidentally deleting their own organization if they are part of it
    if (req.user?.tenant_id === id) {
      throw new ForbiddenError('You cannot delete the organization you are currently logged into.');
    }

    const tenant = await tenantRepo.getTenantById(id);
    if (!tenant) throw new NotFoundError('Tenant not found');

    // Protect the system tenant from deletion
    if (tenant.slug === 'system') {
      throw new ForbiddenError('The core system organization cannot be deleted.');
    }

    await tenantRepo.deleteTenant(id);

    await auditRepo.logAction({
      actor_id: req.user?.id,
      action: auditRepo.AuditActions.TENANT_DELETED,
      metadata: { tenant_id: id, name: tenant?.name }
    });

    res.status(200).json({
      success: true,
      message: 'Tenant deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles organization plan upgrades for the Tenant Admin.
 */
export async function upgradePlan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenantId = req.user?.tenant_id;
    const { plan_id } = req.body;

    if (!tenantId) throw new ForbiddenError('Administrative access required.');
    if (!plan_id) throw new BadRequestError('Target plan must be specified.');

    const tenant = await tenantRepo.getTenantById(tenantId);
    if (!tenant) throw new NotFoundError('Organization not found.');

    // 1. Prevent redundant plan changes
    if (tenant.plan_id === plan_id) {
      throw new BadRequestError('You are already subscribed to this plan.');
    }

    // 2. Enforce 30-day billing cycle lock on paid plan changes (bypass in development for easy testing)
    const settings = typeof tenant.settings === 'string' ? JSON.parse(tenant.settings) : (tenant.settings || {});
    if (settings.last_plan_change_at && env.NODE_ENV !== 'development') {
      const lastChange = new Date(settings.last_plan_change_at);
      const daysSinceChange = (Date.now() - lastChange.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceChange < 30) {
        const remainingDays = Math.ceil(30 - daysSinceChange);
        throw new BadRequestError(`Plan changes are locked to once per billing cycle. You recently changed your plan. You can adjust your plan again in ${remainingDays} days, or contact Support for assistance.`);
      }
    }

    // Update settings to track this plan change
    settings.last_plan_change_at = new Date().toISOString();
    settings.current_plan_start_at = new Date().toISOString();

    const updated = await tenantRepo.updateTenant(tenantId, { plan_id, settings });

    await auditRepo.logAction({
      actor_id: req.user?.id,
      action: auditRepo.AuditActions.TENANT_UPDATED,
      metadata: { tenant_id: tenantId, action: 'plan_upgrade', new_plan_id: plan_id }
    });

    res.status(200).json({
      success: true,
      message: 'Subscription plan updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}
