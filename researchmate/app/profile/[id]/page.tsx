'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Project {
  id: string;
  title: string;
  description: string;
  scienceArea: string;
  author: string;
  mediaUrl?: string;
  mediaLikes?: number;
}

export default function ResearcherProfilePage() {
  const params = useParams();
  const router = useRouter();
  const researcherParam = decodeURIComponent((params.username || params.id || '') as string);

  const [projects, setProjects] = useState<Project[]>([]);
  const [researcherName, setResearcherName] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setResearcherName(researcherParam);
      
      const saved = localStorage.getItem('user_projects');
      if (saved) {
        try {
          const allProjects: Project[] = JSON.parse(saved);
          // Фильтруем проекты, созданные этим пользователем
          const userProjects = allProjects.filter(
            p => p.author?.toLowerCase() === researcherParam.toLowerCase()
          );
          setProjects(userProjects);
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [researcherParam]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="text-xs text-gray-500 hover:text-gray-900 font-medium"
        >
          ← Назад к исследователям
        </button>
      </div>

      {/* Информация о пользователе */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-2xl font-bold">
            {researcherName ? researcherName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">{researcherName || 'Исследователь'}</h1>
            <p className="text-xs text-gray-500">Исследователь / Инженер</p>
          </div>
        </div>
      </div>

      {/* Список проектов пользователя */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-gray-900">Проекты автора ({projects.length})</h2>

        {projects.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center space-y-2">
            <p className="text-xs text-gray-500">У этого исследователя пока нет созданных проектов в памяти браузера.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {projects.map((project) => (
              <div 
                key={project.id}
                onClick={() => router.push(`/projects/${project.id}`)}
                className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:border-indigo-500 transition-all cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                    {project.scienceArea || 'Научный проект'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-gray-900">{project.title}</h3>
                <p className="text-xs text-gray-600 line-clamp-2">{project.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}