import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ThemeState {
  isDarkMode: boolean
  toggleTheme: () => void
  setTheme: (isDark: boolean) => void
  initializeTheme: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      isDarkMode: false,

      initializeTheme: () => {
        // Check for saved theme preference or default to system preference
        const savedTheme = localStorage.getItem('theme')
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        
        const isDark = savedTheme === 'dark' || (!savedTheme && systemPrefersDark)
        set({ isDarkMode: isDark })
        
        // Apply theme to document
        if (isDark) {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      },

      toggleTheme: () => {
        const { isDarkMode } = get()
        const newTheme = !isDarkMode
        
        set({ isDarkMode: newTheme })
        localStorage.setItem('theme', newTheme ? 'dark' : 'light')
        
        if (newTheme) {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      },

      setTheme: (isDark: boolean) => {
        set({ isDarkMode: isDark })
        localStorage.setItem('theme', isDark ? 'dark' : 'light')
        
        if (isDark) {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      },
    }),
    {
      name: 'theme-storage',
      partialize: (state) => ({ isDarkMode: state.isDarkMode }),
    }
  )
)