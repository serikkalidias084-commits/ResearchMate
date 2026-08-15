'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function HomePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Проверяем, заходил ли пользователь на сайт ранее
    const hasVisited = localStorage.getItem('researchmate_visited');
    if (hasVisited) {
      router.replace('/researchers');
    } else {
      setIsLoading(false);
    }
  }, [router]);

  const handleGetStarted = () => {
    localStorage.setItem('researchmate_visited', 'true');
    router.push('/researchers');
  };

  if (isLoading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
      {/* Навигация */}
      <header className="max-w-6xl mx-auto w-full px-6 py-6 flex justify-between items-center">
        <div className="text-xl font-bold text-gray-900 tracking-tight">ResearchMate</div>
        <div className="space-x-4">
          <Link href="/login" className="text-xs font-semibold text-gray-700 hover:text-indigo-600 transition-colors">
            Войти
          </Link>
          <Link href="/register" className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm">
            Регистрация
          </Link>
        </div>
      </header>

      {/* Главный блок */}
      <main className="max-w-4xl mx-auto px-6 py-16 text-center">
        <div className="inline-block mb-4 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 text-xs font-medium">
          Платформа для научных коллабораций
        </div>
        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight sm:text-6xl mb-6">
          Welcome to ResearchMate
        </h1>
        <p className="text-base text-gray-600 max-w-2xl mx-auto mb-10 leading-relaxed">
          <strong>ResearchMate</strong> — это современная цифровая экосистема, созданная для того, чтобы привлекать всё больше увлеченных исследователей, объединять единомышленников и помогать людям воплощать смелые идеи в реальные совместные проекты.
        </p>
        <div className="flex justify-center">
          <button 
            onClick={handleGetStarted}
            className="px-8 py-3 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Начать работу
          </button>
        </div>
      </main>

      {/* Футер */}
      <footer className="max-w-6xl mx-auto w-full px-6 py-8 border-t border-gray-200 flex flex-col items-center justify-center text-center text-xs text-gray-500 gap-1.5">
        <p>Создавая среду, где каждый исследователь может найти свою команду.</p>
        <p className="font-semibold text-gray-700">Создатель и дизайнер: Serikkali Dias</p>
      </footer>
    </div>
  );
}