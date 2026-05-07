import * as retentionService from './retention.service.js';

/**
 * Initializes background workers for the platform.
 * Currently handles daily data retention purging.
 */
export function initWorkers() {
  console.log('👷 Background workers initialized');

  // Run purge cycle once a day (24 hours)
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
  
  // Initial run after a small delay (to not block startup)
  setTimeout(() => {
    retentionService.runPurgeCycle().catch(err => console.error('Purge cycle failed:', err));
  }, 10000);

  // Scheduled interval
  setInterval(() => {
    retentionService.runPurgeCycle().catch(err => console.error('Scheduled purge cycle failed:', err));
  }, TWENTY_FOUR_HOURS);
}
