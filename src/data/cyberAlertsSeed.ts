import type { CyberAlertRecord } from '../types/cyberAlerts';

/**
 * No unverified real-world incident is pre-published as an alert.
 * Official advisories collected by the backend and reviewed CMS items
 * are displayed through the alert feed.
 */
export const CYBER_ALERTS_SEED: CyberAlertRecord[] = [];
