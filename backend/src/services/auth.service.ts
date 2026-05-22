import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../core/database.js';
import { createUser, emailExists, findUserByEmail } from '../repositories/user.repository.js';
import * as tenantRepository from '../repositories/tenant.repository.js';
import * as planRepository from '../repositories/plan.repository.js';
import * as userRepository from '../repositories/user.repository.js';
import * as notificationService from './notification.service.js';
import { env } from '../core/env.js';

const SALT_ROUNDS = 10;

/**
 * Registers a new user within an existing tenant.
 */
export async function register(data: any) {
  const { email, password, name, tenant_id, role } = data;

  if (!email || !password || !name || !tenant_id) {
    throw new Error('Email, password, name, and tenant_id are required');
  }

  const exists = await emailExists(email);
  if (exists) {
    throw new Error('Email already exists');
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await createUser({
    email,
    password_hash,
    name,
    tenant_id,
    role,
  });

  const token = jwt.sign(
    {
      id: user.id,
      tenant_id: user.tenant_id,
      role: user.role,
      name: user.name,
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenant_id: user.tenant_id,
      avatar_url: user.avatar_url,
    },
  };
}

/**
 * Registers a new tenant and its first administrator in an atomic transaction.
 * Generates an admin email based on the domain (e.g., admin@domain.com).
 */
export async function registerTenant(data: any) {
  const { company_name, domain_name, admin_name, password } = data;
  const plan_name = data.plan_name || 'free';

  if (!company_name || !domain_name || !admin_name || !password) {
    throw new Error('All fields are required (company_name, domain_name, admin_name, password)');
  }

  // Standardize domain/slug
  const slug = domain_name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-.]/g, '');
  
  const existingTenant = await tenantRepository.getTenantBySlug(slug);
  if (existingTenant) {
    throw new Error('This domain name is already taken');
  }

  const adminEmail = `admin@${slug}`;
  const existingUser = await findUserByEmail(adminEmail);
  if (existingUser) {
    throw new Error(`The automatically generated email ${adminEmail} is already in use`);
  }

  const plan = await planRepository.getPlanByName(plan_name);
  if (!plan) {
    throw new Error(`Plan "${plan_name}" not found`);
  }

  const result = await db.transaction(async (trx) => {
    // 1. Create the tenant
    const tenant = await tenantRepository.createTenant({
      name: company_name,
      slug: slug,
      plan_id: plan.id,
    }, trx);

    // 2. Hash admin password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // 3. Create the tenant_admin user
    const user = await createUser({
      email: adminEmail,
      password_hash: passwordHash,
      name: admin_name,
      tenant_id: tenant.id,
      role: 'tenant_admin',
    }, trx);

    // 4. Generate JWT
    const token = jwt.sign(
      {
        id: user.id,
        tenant_id: user.tenant_id,
        role: user.role,
        name: user.name,
        email: user.email,
      },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return {
      token,
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
      user: { id: user.id, email: user.email, name: user.name, role: user.role, avatar_url: user.avatar_url },
    };
  });

  // After transaction completes, notify superadmins about the new tenant
  try {
    const allUsers = await db('users').where({ role: 'superadmin' }).select('id', 'tenant_id');
    for (const admin of allUsers) {
      notificationService.notify(admin.id, admin.tenant_id || 0, {
        title: `New tenant onboarded: ${company_name}`,
        body: `Domain: ${slug} | Plan: ${plan_name} | Admin: ${admin_name}`,
        data: { event_type: 'tenant_onboarded', tenant_name: company_name, tenant_slug: slug },
      }).catch(() => {});
    }
  } catch (err) {
    console.warn('Failed to notify superadmins about new tenant:', err);
  }

  return result;
}

/**
 * Authenticates a user and returns a JWT token.
 */
export async function login(data: any) {
  const { email, password } = data;
  
  // Make sure rememberMe evaluates properly regardless of boolean or string payload
  const rememberMe = data.rememberMe === true || data.rememberMe === 'true';

  if (!email || !password) {
    throw new Error('Email and password are required');
  }

  const user = await findUserByEmail(email);
  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }

  // Verify that the tenant still exists and is active
  // Superadmins are exempt from this check to prevent lockouts if the system tenant is modified
  if (user.role !== 'superadmin') {
    const tenant = await tenantRepository.getTenantById(user.tenant_id);
    if (!tenant) {
      throw new Error('This organization no longer exists');
    }
    if (!tenant.is_active) {
      throw new Error('This organization has been deactivated');
    }
  }

  const token = jwt.sign(
    {
      id: user.id,
      tenant_id: user.tenant_id,
      role: user.role,
      name: user.name,
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: rememberMe ? '7d' : '1h' }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenant_id: user.tenant_id,
      avatar_url: user.avatar_url,
    },
  };
}