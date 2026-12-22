import path from 'path'

// Signs in once per environment (dev/local) and caches the session so individual
// tests can reuse it via `storageState`
export const authFile = (projectName: string) => path.join(__dirname, '..', '.auth', `${projectName}-assessor.json`)
