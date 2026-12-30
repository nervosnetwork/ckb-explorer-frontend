import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import en from '../locales/en.json'
import zh from '../locales/zh.json'
import { includes } from './array'

export const SupportedLngs = ['en', 'zh'] as const
export type SupportedLng = (typeof SupportedLngs)[number]
export const isSupportedLng = (value: unknown): value is SupportedLng => includes(SupportedLngs, value)

// export this method for testing
export const initI18n = async () => {
  i18n.use(initReactI18next).init({
    resources: {
      en,
      zh,
    },
    supportedLngs: SupportedLngs,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  })
}

initI18n()

export const useCurrentLanguage = (): SupportedLng => {
  const { i18n } = useTranslation()
  const currentLanguage = i18n.language
  if (currentLanguage !== 'en' && currentLanguage !== 'zh') {
    throw new Error('Not supported language')
  }
  return currentLanguage
}

export function addI18nPrefix(url: string, lng?: string) {
  if (lng == null || !url.startsWith('/')) return url

  return `/${lng}${url}`
}

export function removeI18nPrefix(url: string) {
  const prefix = SupportedLngs.find(lng => url.startsWith(`/${lng}`))
  if (prefix == null) return url

  return url.slice(prefix.length + 1)
}
