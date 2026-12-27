/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENABLE_3D?: string;
  readonly VITE_ENABLE_SERVER_AGENT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
