export const featureFlags = {
  /** Set VITE_ENABLE_3D=false to use the stable non-3D map fallback. */
  threeD: import.meta.env.VITE_ENABLE_3D !== 'false',
  /** Reserved for the server-backed provider adapter; the local deterministic agent remains the fallback. */
  serverAgent: import.meta.env.VITE_ENABLE_SERVER_AGENT !== 'false',
} as const;
