// src/config.ts
export type AppMode = 'demo' | 'api'

const rawMode = import.meta.env.VITE_APP_MODE
const rawApiUrl = import.meta.env.VITE_API_URL

export type Config =
  | { valid: true; mode: AppMode; apiUrl: string | null }
  | { valid: false; reason: string }

function resolve(): Config {
  if (rawMode !== 'demo' && rawMode !== 'api') {
    return {
      valid: false,
      reason:
        'Configuration invalide : VITE_APP_MODE doit valoir "demo" ou "api". ' +
        'Copie env.example vers .env.local et renseigne cette variable.',
    }
  }
  if (rawMode === 'api') {
    if (!rawApiUrl || typeof rawApiUrl !== 'string' || !/^https?:\/\//.test(rawApiUrl)) {
      return {
        valid: false,
        reason:
          'Configuration invalide : VITE_API_URL doit être une URL http(s) absolue ' +
          'lorsque VITE_APP_MODE=api (ex. http://127.0.0.1:5000/api).',
      }
    }
    return { valid: true, mode: 'api', apiUrl: rawApiUrl.replace(/\/+$/, '') }
  }
  return { valid: true, mode: 'demo', apiUrl: null }
}

export const config: Config = resolve()

export const isDemo = config.valid && config.mode === 'demo'
export const isApi = config.valid && config.mode === 'api'

/**
 * URL de base utilisée uniquement en mode API.
 * Lève une erreur si appelée hors mode API — évite les usages accidentels.
 */
export function getApiBase(): string {
  if (!config.valid) throw new Error(config.reason)
  if (config.mode !== 'api' || !config.apiUrl) {
    throw new Error('getApiBase() appelée hors du mode API.')
  }
  return config.apiUrl
}