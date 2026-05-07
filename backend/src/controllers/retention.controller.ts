import type { Request, Response } from 'express';
import * as retentionService from '../services/retention.service.js';

export async function getPolicies(req: Request, res: Response) {
  try {
    const policies = await retentionService.getGlobalPolicies();
    res.json({ success: true, data: policies });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function updatePolicy(req: Request, res: Response) {
  const { entity_type, retention_days, is_active } = req.body;
  
  if (!entity_type || retention_days === undefined) {
    return res.status(400).json({ success: false, message: 'entity_type and retention_days are required' });
  }

  try {
    await retentionService.updateGlobalPolicy(entity_type, retention_days, is_active);
    res.json({ success: true, message: `Retention policy for ${entity_type} updated.` });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function triggerManualPurge(req: Request, res: Response) {
  try {
    const results = await retentionService.runPurgeCycle();
    res.json({ success: true, data: results });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}
