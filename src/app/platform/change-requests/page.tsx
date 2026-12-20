import { PlatformChangeRequestsClient } from './platform-change-requests-client';

export const metadata = {
  title: 'Platform change requests',
  robots: { index: false, follow: false },
};

export default function PlatformChangeRequestsPage() {
  return <PlatformChangeRequestsClient />;
}