/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENABLE_3D?: string;
  readonly VITE_ENABLE_SERVER_AGENT?: string;
  readonly VITE_AGENT_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
