/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Shared secret sent as the x-dashboard-token header — see packages/server/src/middleware/dashboardAuth.ts. Not a real secret once bundled; gates casual access only (see plan). */
  readonly VITE_DASHBOARD_ACCESS_TOKEN: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
