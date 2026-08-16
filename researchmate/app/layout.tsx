import './globals.css';
import Navbar from './components/Navbar';
import Link from 'next/link';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.theme === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 min-h-screen transition-colors pb-16 md:pb-0">
        <Navbar />
        <main>{children}</main>

        {/* Мобильная нижняя панель навигации */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 px-4 py-2 flex justify-around items-center z-50 shadow-lg">
          <Link href="/projects" className="flex flex-col items-center text-[10px] font-bold text-zinc-600 dark:text-zinc-400 hover:text-indigo-600">
            <span className="text-lg">📁</span>
            Проекты
          </Link>
          <Link href="/researchers" className="flex flex-col items-center text-[10px] font-bold text-zinc-600 dark:text-zinc-400 hover:text-indigo-600">
            <span className="text-lg">🧪</span>
            Наука
          </Link>
          <Link href="/chats" className="flex flex-col items-center text-[10px] font-bold text-zinc-600 dark:text-zinc-400 hover:text-indigo-600">
            <span className="text-lg">💬</span>
            Чаты
          </Link>
          <Link href="/groups" className="flex flex-col items-center text-[10px] font-bold text-zinc-600 dark:text-zinc-400 hover:text-indigo-600">
            <span className="text-lg">👥</span>
            Группы
          </Link>
          <Link href="/profile" className="flex flex-col items-center text-[10px] font-bold text-indigo-600">
            <span className="text-lg">👤</span>
            Профиль
          </Link>
        </nav>
      </body>
    </html>
  );
}