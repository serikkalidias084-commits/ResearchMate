'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

interface Profile {
  id: string;
  username?: string;
  name?: string;
  role?: string;
  description?: string;
  skills?: string[] | string;
}

interface Project {
  id: string;
  title: string;
  description: string;
  scienceArea: string;
  comments?: any[];
  [key: string]: any; // Позволяет читать любые другие поля из базы
}

export default function UserPublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const userId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userProjects, setUserProjects] = useState<Project[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      if (!userId) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (!profileError && profileData) {
        setProfile(profileData);
      }

      // Временный запрос: берем ВСЕ проекты, чтобы отладочно посмотреть их структуру в консоли
      const { data: allProjects, error: projError } = await supabase
        .from('projects')
        .select('*');

      console.log("Все проекты из базы:", allProjects);
      console.log("Текущий ID пользователя в профиле:", userId);
      console.log("Юзернейм профиля:", profileData?.username);

      if (allProjects) {
        // Пытаемся найти проекты, у которых хоть какое-то поле совпадает с ID или юзернеймом
        const filtered = allProjects.filter((p) => 
          p.author_id === userId || 
          p.user_id === userId || 
          p.owner_id === userId || 
          p.user_uuid === userId ||
          p.profile_id === userId ||
          p.username === profileData?.username ||
          p.author === profileData?.username
        );
        setUserProjects(filtered);
      }

      setLoading(false);
    }

    loadProfile();
  }, [userId, supabase]);

  const handleStartChat = () => {
    if (currentUserId === userId) {
      alert('Это ваш собственный профиль');
      return;
    }
    router.push(`/chats?with=${userId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-xs text-zinc-400 font-medium">
        Загрузка профиля...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-white text-zinc-600 flex items-center justify-center text-xs flex-col gap-4 font-medium">
        <p>Пользователь не найден.</p>
        <Link href="/researchers" className="text-indigo-600 hover:underline font-bold">← Назад к исследователям</Link>
      </div>
    );
  }

  const username = profile.username || profile.name || 'Участник';
  
  let skillsList: string[] = [];
  if (Array.isArray(profile.skills)) {
    skillsList = profile.skills;
  } else if (typeof profile.skills === 'string') {
    skillsList = profile.skills.split(',').map(s => s.trim()).filter(Boolean);
  }

  const totalReceivedComments = userProjects.reduce((acc, p) => acc + (p.comments?.length || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50/60 to-white text-zinc-900 p-6 flex flex-col items-center">
      <div className="max-w-2xl w-full space-y-6">
        
        <button
          onClick={() => router.push('/researchers')}
          className="px-4 py-2 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-bold rounded-2xl border border-zinc-200/80 transition-all shadow-sm flex items-center gap-1.5"
        >
          <span>←</span> Назад к исследователям
        </button>

        <div className="bg-white border border-zinc-200/70 p-8 rounded-3xl space-y-6 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-2xl shadow-sm border border-indigo-100/50">
                {username.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-lg font-bold text-zinc-900">{username}</h1>
                <p className="text-xs font-bold text-indigo-600">{profile.role || 'Исследователь'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {currentUserId !== userId && (
                <button
                  onClick={handleStartChat}
                  className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
                >
                  <span>💬</span> Написать
                </button>
              )}

              <div className="flex gap-2">
                <div className="bg-zinc-50 border border-zinc-200/70 px-3.5 py-2 rounded-2xl text-center shadow-sm">
                  <span className="block text-[9px] font-bold text-zinc-400 uppercase">Проекты</span>
                  <span className="text-xs font-black text-indigo-600">{userProjects.length}</span>
                </div>
                <div className="bg-zinc-50 border border-zinc-200/70 px-3.5 py-2 rounded-2xl text-center shadow-sm">
                  <span className="block text-[9px] font-bold text-zinc-400 uppercase">Отзывы</span>
                  <span className="text-xs font-black text-indigo-600">{totalReceivedComments}</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">О себе</h3>
            <p className="text-xs text-zinc-700 leading-relaxed bg-zinc-50/80 p-4 rounded-2xl border border-zinc-200/60 shadow-sm">
              {profile.description || 'Описание профиля пока не заполнено владельцем.'}
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Навыки и технологии</h3>
            {skillsList.length === 0 ? (
              <p className="text-xs text-zinc-400 italic">Навыки не указаны.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skillsList.map((skill, index) => (
                  <span key={index} className="text-xs bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1.5 rounded-xl font-bold shadow-sm">
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-zinc-200/70 p-8 rounded-3xl space-y-4 shadow-sm">
          <h3 className="text-sm font-black text-zinc-900">Опубликованные работы участника</h3>
          
          <div className="space-y-3">
            {userProjects.length === 0 ? (
              <p className="text-xs text-zinc-400 italic py-4 text-center">У пользователя пока нет проектов.</p>
            ) : (
              userProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="bg-zinc-50/80 hover:bg-zinc-100/80 border border-zinc-200/70 p-4 rounded-2xl flex items-center justify-between gap-4 transition-all block shadow-sm"
                >
                  <div className="space-y-1 overflow-hidden">
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-lg shadow-sm">
                      {project.scienceArea || 'Наука'}
                    </span>
                    <h4 className="text-xs font-bold text-zinc-900 truncate">{project.title}</h4>
                    <p className="text-[11px] text-zinc-500 line-clamp-1">{project.description}</p>
                  </div>
                  <span className="text-xs font-bold text-indigo-600 flex-shrink-0">Открыть →</span>
                </Link>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}