/**
 * Local UI preview with an in-memory data layer (no Firebase reads/writes, no login).
 * Used to review and screenshot the logged-in pages:  npx vite --config dev/vite.preview.config.ts
 * Not part of the production build.
 */
import { fileURLToPath } from 'node:url'
import { mergeConfig, Plugin } from 'vite'
import baseConfig from '../vite.config'

const mock = (name: string) => fileURLToPath(new URL(`./mocks/${name}`, import.meta.url))

const replacements: [RegExp, string][] = [
  [/src\/features\/authentication\/hooks\/useAuth\.ts$/, mock('useAuth.ts')],
  [/src\/features\/authentication\/hooks\/useUserData\.ts$/, mock('useUserData.ts')],
  [/src\/features\/reveille\/hooks\/useReveilleQueue\.ts$/, mock('useReveilleQueue.ts')],
  [/src\/features\/reveille\/hooks\/useReveillePlayed\.ts$/, mock('useReveillePlayed.ts')],
  [/src\/features\/reveille\/hooks\/useReveilleCensored\.ts$/, mock('useReveilleCensored.ts')],
  [/src\/features\/reveille\/hooks\/useReveilleConfig\.ts$/, mock('useReveilleConfig.ts')],
  [/src\/features\/reveille\/services\/reveilleDb\.ts$/, mock('reveilleDb.ts')],
]

const mockDataLayer = (): Plugin => ({
  name: 'cbshub-mock-data-layer',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (importer?.includes('/dev/mocks/')) return null
    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
    if (!resolved) return null
    const hit = replacements.find(([pattern]) => pattern.test(resolved.id))
    return hit ? hit[1] : null
  },
})

export default mergeConfig(baseConfig, {
  plugins: [mockDataLayer()],
  server: { port: 3100 },
})
