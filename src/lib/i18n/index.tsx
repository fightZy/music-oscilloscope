import { useState, useEffect, createContext, useContext, ReactNode } from 'react'
import zhCN from './locales/zh-CN.json'
import enUS from './locales/en-US.json'

export type Locale = 'zh-CN' | 'en-US'

type Messages = typeof zhCN

const messages: Record<Locale, Messages> = {
  'zh-CN': zhCN,
  'en-US': enUS,
}

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string) => string
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined)

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) {
    // Fallback for when used outside provider
    return {
      locale: 'zh-CN',
      setLocale: () => {},
      t: (key: string) => key,
    }
  }
  return context
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    const stored = localStorage.getItem('locale')
    if (stored === 'zh-CN' || stored === 'en-US') {
      return stored
    }
    // Detect browser language
    const browserLang = navigator.language
    return browserLang.startsWith('zh') ? 'zh-CN' : 'en-US'
  })

  useEffect(() => {
    localStorage.setItem('locale', locale)
    document.documentElement.lang = locale
  }, [locale])

  const t = (key: string): string => {
    const keys = key.split('.')
    let value: unknown = messages[locale]
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = (value as Record<string, unknown>)[k]
      } else {
        return key // Return key if not found
      }
    }
    
    return typeof value === 'string' ? value : key
  }

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  )
}

