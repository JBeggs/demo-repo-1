import { mockApiEnabled } from './mock-backend';
import { serverRunsOnVercel } from './server-writable-path';

export const PLATFORM_CHANGE_REQUESTS_DISABLED_MESSAGE =
  'Platform change requests are disabled on this serverless deployment. Requests are not stored in /tmp — use a host with durable disk or wait for a backend API.';

/** JSON file store under /tmp is not durable on Vercel — disable rather than silently lose data. */
export function platformChangeRequestsServerEnabled(): boolean {
  if (mockApiEnabled()) return true;
  return !serverRunsOnVercel();
}
