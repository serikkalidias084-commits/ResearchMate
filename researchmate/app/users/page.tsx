'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface Project {
  id: string;
  title: string;
  description: string;
  author: string;
}

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const username = decodeURIComponent(params.id as string);

  const [profile, setProfile] = useState({
    role: 'Исследователь / Инженер',
    skills: 'Не указаны',
    bio: 'Пока нет описания профиля.',
    avatarUrl: ''
  });
  const [userProjects, setUserProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && username) {
      // Загружаем данные профиля
      const profiles = JSON.parse(localStorage.getItem('user_profiles') || '{}');
      const avatars = JSON.parse(localStorage.getItem('user_avatars') || '{}');
      
      if (profiles[username]) {
        setProfile({
          role: profiles[username].role || 'Исследователь / Инженер',
          skills: profiles[username].skills || 'Не указаны',
          bio: profiles[username].bio || 'Пока нет описания профиля.',
          avatarUrl: avatars[username] || profiles[username].avatarUrl || ''
        });
      } else {
        setProfile(prev => ({
          ...prev,
          avatarUrl: avatars[username] || ''
        }));
      }

      // Загружаем проекты этого пользователя
      const allProjects: Project[] = JSON.parse(localStorage.getItem('projects') || '[]');
      const filtered = allProjects.filter(p => p.author === username);
      setUserProjects(filtered);
    }
  }, [username]);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Кнопка назад */}
      <button 
        onClick={() => router.back()} 
        className="text-sm text-gray-500 hover:text-gray-900 mb-6 flex items-center gap-1 font-medium"
      >
        ← Назад
      </button>

      {/* Шапка профиля */}
      <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm mb-8 flex flex-col md:flex-row items-center gap-6">
        <div className="w-24 h-24 rounded-full overflow-hidden bg-gradient-to-tr from-indigo-500 to-purple-500 flex-shrink-0 flex items-center justify-center text-white font-bold text-3xl shadow-md">
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt={username} className="w-full h-full object-cover" />
          ) : (
            username?.charAt(0).toUpperCase()
          )}
        </div>
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{username}</h1>
          <p className="text-sm text-indigo-600 font-semibold mb-3">{profile.role}</p>
          <p className="text-sm text-gray-600 mb-4">{profile.bio}</p>
          <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-xl inline-block">
            <span className="font-medium text-gray-700">Навыки:</span> {profile.skills}
          </div>
        </div>
        <div>
          <Link 
            href={`/chats?user=${username}`}
            className="px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm inline-block"
          >
            Написать сообщение
          </Link>
        </div>
      </div>

      {/* Список проектов исследователя */}
      <h2 className="text-xl font-bold text-gray-900 mb-4">Проекты пользователя ({userProjects.length})</h2>
      
      {userProjects.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center text-gray-500">
          У этого пользователя пока нет опубликованных проектов.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {userProjects.map((proj) => (
            <div key={proj.id} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 mb-2">{proj.title}</h3>
                <p className="text-xs text-gray-600 line-clamp-3 mb-4">{proj.description}</p>
              </div>
              <Link 
                href={`/projects/${proj.id}`}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors self-start"
              >
                Подробнее →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}