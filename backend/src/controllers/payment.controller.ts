import type { Response, NextFunction } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../core/env.js';
import * as planRepo from '../repositories/plan.repository.js';
import * as tenantRepo from '../repositories/tenant.repository.js';
import * as auditRepo from '../repositories/audit.repository.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../shared/errors/app-error.js';

/**
 * Creates a new Razorpay Order for a subscription plan upgrade.
 */
export async function createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenantId = req.user?.tenant_id;
    const { plan_id } = req.body;

    if (!tenantId) throw new ForbiddenError('Administrative access required.');
    if (!plan_id) throw new BadRequestError('Plan ID must be specified.');

    const tenant = await tenantRepo.getTenantWithPlan(tenantId);
    if (!tenant) throw new NotFoundError('Organization not found.');

    // 1. Prevent redundant purchases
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
        throw new BadRequestError(`Plan changes are locked to once per billing cycle. You recently changed your plan. You can adjust your plan again in ${remainingDays} days, or contact Support for immediate billing adjustments.`);
      }
    }

    const plan = await planRepo.getPlanById(plan_id);
    if (!plan) throw new NotFoundError('Subscription plan not found.');

    // If the plan is free, or price is 0, allow direct upgrade on verification endpoint
    const price = Number(plan.monthly_price || 0);
    if (price <= 0) {
      return res.status(200).json({
        success: true,
        directUpgrade: true,
        message: 'Plan is free. Direct upgrade available.'
      });
    }

    const keyId = env.RAZORPAY_KEY_ID || 'rzp_test_z3817F9sKzP3e9';
    const keySecret = env.RAZORPAY_KEY_SECRET && env.RAZORPAY_KEY_SECRET !== 'your_razorpay_secret_here' 
      ? env.RAZORPAY_KEY_SECRET 
      : null;

    const amountInSubunit = Math.round(price * 100); // smallest currency unit (paise/cents)
    // Force INR fallback when using Indian test credentials to guarantee compatibility
    const isIndianTestKey = keyId.startsWith('rzp_test_');
    const currency = isIndianTestKey ? 'INR' : (plan.currency || 'INR');

    // If secret key is not set or placeholder, return a mockup order for sandbox testing
    if (!keySecret) {
      console.warn('⚠️ [PaymentController] Razorpay Secret Key is missing or default placeholder. Using sandbox mock order.');
      const mockOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
      return res.status(200).json({
        success: true,
        sandbox: true,
        key_id: keyId,
        order_id: mockOrderId,
        amount: amountInSubunit,
        currency,
        plan_name: plan.display_name,
        company_name: req.user?.name || 'Workspace Upgrade'
      });
    }

    // Initialize Razorpay SDK
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    const order = await razorpay.orders.create({
      amount: amountInSubunit,
      currency,
      receipt: `receipt_plan_${plan.id}_tenant_${tenantId}_${Date.now()}`
    });

    res.status(200).json({
      success: true,
      sandbox: false,
      key_id: keyId,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      plan_name: plan.display_name,
      company_name: req.user?.name || 'Workspace Upgrade'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Verifies Razorpay payment signatures and upgrades the plan upon success.
 */
export async function verifyPayment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenantId = req.user?.tenant_id;
    const { plan_id, razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    if (!tenantId) throw new ForbiddenError('Administrative access required.');
    if (!plan_id) throw new BadRequestError('Plan ID must be specified.');

    const plan = await planRepo.getPlanById(plan_id);
    if (!plan) throw new NotFoundError('Target subscription plan not found.');

    const price = Number(plan.monthly_price || 0);

    // Direct Upgrade for Free plans
    if (price <= 0) {
      const tenant = await tenantRepo.getTenantById(tenantId);
      const settings = typeof tenant?.settings === 'string' ? JSON.parse(tenant.settings) : (tenant?.settings || {});
      settings.last_plan_change_at = new Date().toISOString();
      settings.current_plan_start_at = new Date().toISOString();

      const updated = await tenantRepo.updateTenant(tenantId, { plan_id, settings });

      await auditRepo.logAction({
        actor_id: req.user?.id,
        action: auditRepo.AuditActions.TENANT_UPDATED,
        metadata: { tenant_id: tenantId, action: 'plan_upgrade_free', new_plan_id: plan_id }
      });

      return res.status(200).json({
        success: true,
        message: 'Subscription plan upgraded successfully (Free Plan)',
        data: updated
      });
    }

    const keySecret = env.RAZORPAY_KEY_SECRET && env.RAZORPAY_KEY_SECRET !== 'your_razorpay_secret_here'
      ? env.RAZORPAY_KEY_SECRET
      : null;

    let isVerified = false;

    if (!keySecret) {
      // Sandbox bypass mode
      console.warn('⚠️ [PaymentController] Sandbox Mode: Skipping real signature validation.');
      isVerified = true;
    } else {
      if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
        throw new BadRequestError('Payment ID, Order ID, and Signature are required for verification.');
      }

      // Standard Razorpay signature verification
      const body = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(body.toString())
        .digest("hex");

      isVerified = expectedSignature === razorpay_signature;
    }

    if (!isVerified) {
      throw new BadRequestError('Invalid payment signature. Verification failed.');
    }

    // Signature valid! Perform database upgrade
    const tenant = await tenantRepo.getTenantById(tenantId);
    const settings = typeof tenant?.settings === 'string' ? JSON.parse(tenant.settings) : (tenant?.settings || {});
    settings.last_plan_change_at = new Date().toISOString();
    settings.current_plan_start_at = new Date().toISOString();

    const updated = await tenantRepo.updateTenant(tenantId, { plan_id, settings });

    // Log to governance audit logs
    await auditRepo.logAction({
      actor_id: req.user?.id,
      action: auditRepo.AuditActions.TENANT_UPDATED,
      metadata: { 
        tenant_id: tenantId, 
        action: 'plan_upgrade_paid', 
        new_plan_id: plan_id,
        razorpay_order_id,
        razorpay_payment_id
      }
    });

    res.status(200).json({
      success: true,
      message: 'Subscription plan upgraded successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}
