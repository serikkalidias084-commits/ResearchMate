'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Profile {
  id: string;
  name?: string;
  username?: string;
  role?: string;
  description?: string;
  skills?: string[];
}

export default function ResearchersPage() {
  const [researchers, setResearchers] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function checkUserAndLoad() {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push('/login');
        return;
      }

      const { data, error } = await supabase.from('profiles').select('*');
      if (data) {
        // Безопасно преобразуем skills в массив независимо от того, как они пришли из базы
        const formatted = data.map((item: any) => {
          let skillsList: string[] = [];
          
          if (Array.isArray(item.skills)) {
            skillsList = item.skills;
          } else if (typeof item.skills === 'string') {
            // Очищаем от возможных фигурных скобок Postgres и разбиваем по запятой
            skillsList = item.skills
              .replace(/[{}]/g, '')
              .split(',')
              .map((s: string) => s.trim())
              .filter(Boolean);
          }

          return {
            ...item,
            skills: skillsList,
          };
        });

        setResearchers(formatted);
      }
      setLoading(false);
    }

    checkUserAndLoad();
  }, [router, supabase]);

  const filteredResearchers = researchers.filter((res) => {
    const name = res.name || res.username || '';
    const role = res.role || '';
    const query = searchQuery.toLowerCase();
    return name.toLowerCase().includes(query) || role.toLowerCase().includes(query);
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-xs font-mono text-zinc-400">
        Загрузка пространства...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50/60 to-white text-zinc-900 px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Шапка страницы */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-100 pb-6">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-zinc-900 mb-1">Исследователи</h1>
            <p className="text-xs text-zinc-500 font-medium">Сообщество инженеров, разработчиков и ученых платформы.</p>
          </div>
          <div className="bg-indigo-50/80 border border-indigo-100 px-4 py-2 rounded-2xl flex items-center gap-2 self-start md:self-auto shadow-sm">
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
            <span className="text-xs font-bold text-indigo-900">{filteredResearchers.length} участников</span>
          </div>
        </div>

        {/* Строка поиска */}
        <div className="relative">
          <span className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-zinc-400 text-xs">
            🔍
          </span>
          <input
            type="text"
            placeholder="Поиск по имени, роли или навыкам..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3.5 bg-white border border-zinc-200/80 rounded-2xl text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 shadow-sm transition-all"
          />
        </div>

        {/* Сетка карточек */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredResearchers.length === 0 ? (
            <div className="col-span-2 py-16 text-center bg-white border border-zinc-100 rounded-3xl shadow-sm space-y-2">
              <p className="text-sm font-bold text-zinc-800">Ничего не найдено</p>
              <p className="text-xs text-zinc-400">Попробуйте изменить поисковый запрос.</p>
            </div>
          ) : (
            filteredResearchers.map((researcher) => {
              const displayName = researcher.name || researcher.username || 'Участник';
              const initial = displayName.charAt(0).toUpperCase();

              return (
                <Link
                  key={researcher.id}
                  href={`/researchers/${researcher.id}`}
                  className="bg-white border border-zinc-200/70 p-6 rounded-3xl space-y-4 shadow-sm hover:shadow-xl hover:border-indigo-200 transition-all duration-300 flex flex-col justify-between group cursor-pointer block"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-bold text-base shadow-md shadow-indigo-500/20 flex-shrink-0 group-hover:scale-105 transition-transform">
                        {initial}
                      </div>
                      <div className="overflow-hidden">
                        <h3 className="text-sm font-bold text-zinc-900 truncate">{displayName}</h3>
                        <p className="text-xs font-semibold text-indigo-600 mt-0.5">{researcher.role || 'Исследователь'}</p>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed bg-zinc-50/60 p-3.5 rounded-2xl border border-zinc-100">
                      {researcher.description || 'Описание профиля пока не заполнено владельцем.'}
                    </p>

                    {researcher.skills && researcher.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {researcher.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] bg-indigo-50/60 text-indigo-700 px-3 py-1 rounded-xl font-medium border border-indigo-100/50"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}