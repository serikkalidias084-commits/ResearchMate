'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const pathname = usePathname();

  if (pathname === '/login') return null;

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        
        {/* Логотип */}
        <Link href="/researchers" className="flex items-center gap-2 font-black text-gray-900 text-base tracking-tight">
          <div className="w-8 h-8 bg-indigo-600 text-white rounded-xl flex items-center justify-center font-bold text-xs shadow-sm shadow-indigo-200">
            RM
          </div>
          ResearchMate
        </Link>

        {/* Навигационные ссылки */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-gray-600">
          <Link 
            href="/researchers" 
            className={`hover:text-indigo-600 transition-colors ${pathname === '/researchers' ? 'text-indigo-600 font-bold' : ''}`}
          >
            Исследователи
          </Link>
          <Link 
            href="/chats" 
            className={`hover:text-indigo-600 transition-colors ${pathname.startsWith('/chats') ? 'text-indigo-600 font-bold' : ''}`}
          >
            Чаты
          </Link>
          <Link 
            href="/projects" 
            className={`hover:text-indigo-600 transition-colors ${pathname.startsWith('/projects') ? 'text-indigo-600 font-bold' : ''}`}
          >
            Проекты
          </Link>
          <Link 
            href="/groups" 
            className={`hover:text-indigo-600 transition-colors ${pathname.startsWith('/groups') ? 'text-indigo-600 font-bold' : ''}`}
          >
            Сообщества
          </Link>
        </nav>

        {/* Кнопки Входа и Профиля */}
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 text-xs font-semibold text-gray-700 hover:text-indigo-600 transition-colors"
          >
            Вход
          </Link>
          <Link
            href="/profile"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-indigo-100"
          >
            Профиль
          </Link>
        </div>

      </div>
    </header>
  );
}