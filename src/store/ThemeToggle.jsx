import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme, toggleTheme } from './theme';

/** Botón sol/luna: el tema nuevo se revela en un círculo desde el botón. */
export default function ThemeToggle({ className = '' }) {
  const theme = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e.currentTarget)}
      aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={dark ? 'Modo claro' : 'Modo oscuro'}
      className={`relative w-11 h-11 shrink-0 rounded-full overflow-hidden flex items-center justify-center hover:bg-white/10 transition-colors ${className}`}
    >
      <Sun size={20} className={`absolute transition-all duration-500 ${dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`} />
      <Moon size={20} className={`absolute transition-all duration-500 ${dark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
    </button>
  );
}
