import db from "../core/database.js";

export interface CreatePlanData {
  name: string;
  display_name: string;
  max_participants?: number;
  max_concurrent_meetings?: number;
  max_breakout_rooms?: number;
  recording_enabled?: boolean;
  messaging_enabled?: boolean;
  screen_share_enabled?: boolean;
  guest_access_enabled?: boolean;
  price_tier?: string;
  audit_log_storage_days?: number;
  total_users_limit?: number;
  session_time_limit_mins?: number;
  grace_period_secs?: number;
  restrict_external_participants?: boolean;
  monthly_price?: number;
  currency?: string;
  icon_key?: string;
  features?: any;
}

/**
 * Creates a new subscription plan in the database.
 */
export async function createPlan(data: CreatePlanData) {
  const [plan] = await db('plans')
    .insert(data)
    .returning('*');
  return plan;
}

/**
 * Retrieves all available subscription plans.
 */
export async function getAllPlans() {
  return db('plans').select('*').orderBy('id', 'asc');
}

/**
 * Finds a plan by its unique name.
 */
export async function getPlanByName(name: string) {
  return db('plans').where({ name }).first();
}

/**
 * Finds a plan by its unique ID.
 */
export async function getPlanById(id: number) {
  return db('plans').where({ id }).first();
}

/**
 * Updates an existing subscription plan.
 */
export async function updatePlan(id: number, data: Partial<CreatePlanData>) {
  const [plan] = await db('plans')
    .where({ id })
    .update({
      ...data,
      updated_at: db.fn.now(),
    })
    .returning('*');
  return plan;
}

/**
 * Deletes a subscription plan.
 */
export async function deletePlan(id: number) {
  return db('plans').where({ id }).del();
}
