import { defineConfig, presetUno, presetAttributify, presetIcons } from 'unocss'

export default defineConfig({
  presets: [
    presetUno(),
    presetAttributify(),
    presetIcons({
      scale: 1.2,
      warn: true,
    }),
  ],
  theme: {
    colors: {
      primary: {
        DEFAULT: '#3b82f6',
        dark: '#2563eb',
        light: '#60a5fa',
      },
      background: {
        DEFAULT: '#0f172a',
        secondary: '#1e293b',
        tertiary: '#334155',
      },
      surface: {
        DEFAULT: '#1e293b',
        hover: '#334155',
      },
      text: {
        primary: '#f1f5f9',
        secondary: '#cbd5e1',
        muted: '#94a3b8',
      },
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
    },
    breakpoints: {
      xs: '320px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
  },
  shortcuts: {
    // Layout
    'flex-center': 'flex items-center justify-center',
    'flex-between': 'flex items-center justify-between',
    'flex-col-center': 'flex flex-col items-center justify-center',
    
    // Buttons
    'btn-base': 'px-4 py-2 rounded-lg font-medium transition-all duration-200 cursor-pointer',
    'btn-primary': 'btn-base bg-primary text-white hover:bg-primary-dark active:scale-95',
    'btn-secondary': 'btn-base bg-surface text-text-primary hover:bg-surface-hover active:scale-95',
    
    // Cards
    'card': 'bg-surface rounded-xl p-4 shadow-lg',
    'card-hover': 'card hover:bg-surface-hover transition-colors duration-200',
    
    // Inputs
    'input-base': 'px-3 py-2 bg-background-secondary border border-surface-hover rounded-lg text-text-primary focus:outline-none focus:border-primary transition-colors',
    
    // Text
    'text-heading': 'text-2xl font-bold text-text-primary',
    'text-subheading': 'text-lg font-semibold text-text-primary',
    'text-body': 'text-base text-text-secondary',
    'text-caption': 'text-sm text-text-muted',
  },
  safelist: [
    'i-carbon-play',
    'i-carbon-pause',
    'i-carbon-stop',
    'i-carbon-upload',
    'i-carbon-download',
    'i-carbon-settings',
  ],
})

