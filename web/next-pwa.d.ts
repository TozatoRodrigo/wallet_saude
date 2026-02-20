declare module 'next-pwa' {
  import type { NextConfig } from 'next';
  type PWAConfig = {
    dest?: string;
    register?: boolean;
    skipWaiting?: boolean;
    disable?: boolean;
    runtimeCaching?: unknown[];
  };
  const withPWA: (pwaConfig: PWAConfig) => (nextConfig: NextConfig) => NextConfig;
  export default withPWA;
}
