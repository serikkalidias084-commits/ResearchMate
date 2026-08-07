'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Project {
  id: string;
  title: string;
  description: string;
  scienceArea: string;
  author: string;
}

export default function MemberProfilePage() {
  const params = useParams();
  const router = useRouter();
  const memberId = decodeURIComponent((params.id || '') as string);

  const [projects, setProjects] = useState<Project[]>([]);
  const [memberName, setMemberName] = useState('');
  const [currentUser, setCurrentUser] = useState('Dis');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedUser = localStorage.getItem('username') || 'Dis';
      setCurrentUser(savedUser);
      setMemberName(memberId);
      
      const saved = localStorage.getItem('user_projects');
      if (saved) {
        try {
          const allProjects: Project[] = JSON.parse(saved);
          const userProjects = allProjects.filter(
            p => p.author?.toLowerCase() === memberId.toLowerCase()
          );
          setProjects(userProjects);
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [memberId]);

  const isAuthor = currentUser.toLowerCase() === memberId.toLowerCase();

  return (
    <div className="min-h-screen bg-black text-zinc-100 p-6 flex flex-col items-center">
      <div className="max-w-2xl w-full space-y-6">
        <button
          onClick={() => router.back()}
          className="text-zinc-500 hover:text-white font-mono text-xs"
        >
          ← НАЗАД
        </button>

        {/* Профиль пользователя */}
        <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-2xl flex items-center gap-4 shadow-2xl">
          <div className="w-14 h-14 bg-indigo-950 border border-indigo-800 text-indigo-400 rounded-2xl flex items-center justify-center font-black text-xl">
            {memberName ? memberName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h1 className="text-base font-black text-white">{memberName || 'Пользователь'}</h1>
            <p className="text-[10px] font-mono text-zinc-500">
              {isAuthor ? 'Ваш профиль (Автор)' : 'Исследователь / Инженер'}
            </p>
          </div>
        </div>

        {/* Список проектов автора */}
        <div className="space-y-3">
          <h2 className="text-xs font-mono text-zinc-400 uppercase tracking-wider">
            Проекты автора ({projects.length})
          </h2>

          {projects.length === 0 ? (
            <div className="bg-zinc-950 border border-zinc-800 p-8 rounded-2xl text-center text-xs font-mono text-zinc-600">
              У этого исследователя пока нет созданных проектов.
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((project) => (
                <div 
                  key={project.id}
                  onClick={() => router.push(`/projects/${project.id}`)}
                  className="bg-zinc-950 border border-zinc-800 hover:border-indigo-600 p-5 rounded-2xl transition-all cursor-pointer flex items-center justify-between gap-4 shadow-xl"
                >
                  <div className="space-y-2 flex-1">
                    <span className="inline-block text-[10px] font-mono font-bold text-indigo-400 bg-indigo-950 border border-indigo-900 px-2.5 py-1 rounded-lg">
                      {project.scienceArea || 'Научный проект'}
                    </span>
                    <h3 className="text-sm font-black text-white">{project.title}</h3>
                    <p className="text-xs text-zinc-400 line-clamp-2">{project.description}</p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isAuthor ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/projects/${project.id}`);
                        }}
                        className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold rounded-xl transition-all border border-zinc-700"
                      >
                        РЕДАКТИРОВАТЬ
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/projects/${project.id}`);
                        }}
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(99,102,241,0.3)]"
                      >
                        ПРОСМОТР
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}