/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly REACT_APP_apiKey: string
  readonly REACT_APP_authDomain: string
  readonly REACT_APP_projectId: string
  readonly REACT_APP_storageBucket: string
  readonly REACT_APP_messagingSenderId: string
  readonly REACT_APP_appId: string
  readonly REACT_APP_measurementId: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
