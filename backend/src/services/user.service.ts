import bcrypt from 'bcrypt';
import * as userRepository from '../repositories/user.repository.js';
import * as tenantRepository from '../repositories/tenant.repository.js';
import * as notificationService from './notification.service.js';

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

  const user = await userRepository.createUser({
    email,
    password_hash,
    name,
    tenant_id,
    role,
  });

  // Notify the new user with a welcome message
  notificationService.notify(user.id, tenant_id, {
    title: `Welcome to ${tenant.name}!`,
    body: 'Your workspace account has been created. You can now join meetings and collaborate with your team.',
    data: { event_type: 'member_added', tenant_name: tenant.name },
  }).catch(err => console.warn('Failed to send welcome notification:', err));

  return user;
}

/**
 * Lists users belonging to a tenant with pagination.
 */
export async function getTenantUsers(tenant_id: number, page?: number, limit?: number) {
  return userRepository.listUsersByTenant(tenant_id, page, limit);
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

/**
 * Updates the profile of the currently authenticated user.
 */
export async function updateMyProfile(tenant_id: number, user_id: number, data: { name?: string; avatar_url?: string }) {
  const existingUser = await userRepository.findUserById(user_id, tenant_id);
  if (!existingUser) {
    throw new Error('User not found');
  }

  const updateData: any = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.avatar_url !== undefined) updateData.avatar_url = data.avatar_url;

  if (Object.keys(updateData).length === 0) return existingUser;

  return userRepository.updateUser(user_id, tenant_id, updateData);
}

/**
 * securely changes the password for the currently authenticated user.
 */
export async function changeMyPassword(tenant_id: number, user_id: number, current_password: string, new_password: string) {
  if (!current_password || !new_password) {
    throw new Error('Current and new passwords are required');
  }

  const existingUser = await userRepository.findUserById(user_id, tenant_id);
  if (!existingUser) {
    throw new Error('User not found');
  }

  // Use full user record to get password_hash (findUserById might omit it)
  // userRepository.findUserById usually omits password_hash for safety. We need a way to get it.
  const fullUser = await userRepository.findUserByEmail(existingUser.email);
  if (!fullUser) throw new Error('User not found');

  const isMatch = await bcrypt.compare(current_password, fullUser.password_hash);
  if (!isMatch) {
    throw new Error('Incorrect current password');
  }

  const password_hash = await bcrypt.hash(new_password, SALT_ROUNDS);
  return userRepository.updateUser(user_id, tenant_id, { password_hash });
}
