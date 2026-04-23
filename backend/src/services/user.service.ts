import bcrypt from 'bcrypt';
import * as userRepository from '../repositories/user.repository.js';
import * as tenantRepository from '../repositories/tenant.repository.js';

const SALT_ROUNDS = 10;

/**
 * Creates a new user for a specific tenant.
 * Automatically generates the email address using the tenant's domain (slug).
 */
export async function createTenantUser(tenant_id: number, data: any) {
  const { name, email_username, password, role = 'member' } = data;

  if (!name || !email_username || !password) {
    throw new Error('Name, email_username, and password are required');
  }

  const tenant = await tenantRepository.getTenantById(tenant_id);
  if (!tenant) {
    throw new Error('Tenant not found');
  }

  const email = `${email_username.toLowerCase()}@${tenant.slug}`;

  const exists = await userRepository.emailExists(email);
  if (exists) {
    throw new Error(`User with email ${email} already exists`);
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  return userRepository.createUser({
    email,
    password_hash,
    name,
    tenant_id,
    role,
  });
}

/**
 * Lists all users belonging to a tenant.
 */
export async function getTenantUsers(tenant_id: number) {
  return userRepository.listUsersByTenant(tenant_id);
}

/**
 * Updates a user within a tenant.
 */
export async function updateTenantUser(tenant_id: number, user_id: number, data: any) {
  const existingUser = await userRepository.findUserById(user_id, tenant_id);
  if (!existingUser) {
    throw new Error('User not found in this tenant');
  }

  const updateData = { ...data };

  if (updateData.password) {
    updateData.password_hash = await bcrypt.hash(updateData.password, SALT_ROUNDS);
    delete updateData.password;
  }

  // Remove fields that shouldn't be updated directly via this method
  delete updateData.id;
  delete updateData.tenant_id;
  delete updateData.email;

  return userRepository.updateUser(user_id, tenant_id, updateData);
}

/**
 * Deletes a user from a tenant.
 */
export async function deleteTenantUser(tenant_id: number, user_id: number, requester_id: number) {
  const existingUser = await userRepository.findUserById(user_id, tenant_id);
  if (!existingUser) {
    throw new Error('User not found in this tenant');
  }

  if (user_id === requester_id) {
    throw new Error('You cannot delete your own account');
  }

  return userRepository.deleteUser(user_id, tenant_id);
}
