'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Project {
  id: string;
  title: string;
  description: string;
  science_area?: string;
  scienceArea?: string;
  user_id?: string;
  author_id?: string;
  author: string;
  comments?: any[];
}

export default function ProfilePage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [role, setRole] = useState('Исследователь');
  const [description, setDescription] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [saved, setSaved] = useState(false);
  
  const [userProjects, setUserProjects] = useState<Project[]>([]);

  useEffect(() => {
    async function loadUserData() {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
          router.push('/login');
          return;
        }

        setUserId(user.id);

        // 1. Загружаем профиль
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profileData) {
          setUsername(profileData.username || profileData.name || '');
          setRole(profileData.role || 'Исследователь');
          setDescription(profileData.description || '');
          
          setSkillsInput(
            Array.isArray(profileData.skills)
              ? profileData.skills.join(', ')
              : (typeof profileData.skills === 'string' ? profileData.skills : '')
          );
        }

        // 2. Загружаем проекты пользователя
        const { data: projectsData } = await supabase
          .from('projects')
          .select('*')
          .eq('user_id', user.id);

        if (projectsData) {
          setUserProjects(projectsData);
        }
      } catch (err) {
        console.error('Error loading profile:', err);
      } finally {
        setLoading(false);
      }
    }

    loadUserData();
  }, [router, supabase]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    const skillsArray = skillsInput.split(',').map(s => s.trim()).filter(Boolean);

    const { error } = await supabase.from('profiles').upsert({
      id: userId,
      username: username,
      name: username,
      role: role,
      description: description,
      skills: skillsArray,
    });

    if (error) {
      alert('Ошибка сохранения: ' + error.message);
      return;
    }

    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setIsEditing(false);
    }, 800);
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('Вы уверены, что хотите удалить этот проект?')) return;

    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    if (error) {
      alert('Ошибка удаления: ' + error.message);
      return;
    }

    setUserProjects(prev => prev.filter(p => p.id !== projectId));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center text-xs text-gray-500">
        Загрузка профиля...
      </div>
    );
  }

  const skillsList = skillsInput.split(',').map(s => s.trim()).filter(Boolean);
  const totalReceivedComments = userProjects.reduce((acc, p) => acc + (p.comments?.length || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50/50 text-gray-900 px-6 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-gray-900 mb-1">Мой профиль</h1>
            <p className="text-xs text-gray-500">Управление вашими личными данными и карточкой участника.</p>
          </div>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-semibold rounded-xl transition-all shadow-sm"
            >
              ✏️ Редактировать профиль
            </button>
          )}
        </div>

        {!isEditing ? (
          <>
            <div className="bg-white border border-gray-200 p-8 rounded-3xl space-y-6 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-2xl shadow-sm">
                    {username ? username.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{username || 'Без имени'}</h2>
                    <p className="text-xs font-semibold text-indigo-600">{role}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="bg-gray-50 border border-gray-100 px-4 py-2.5 rounded-2xl text-center">
                    <span className="block text-[10px] font-semibold text-gray-400 uppercase">Проекты</span>
                    <span className="text-sm font-black text-indigo-600">{userProjects.length}</span>
                  </div>
                  <div className="bg-gray-50 border border-gray-100 px-4 py-2.5 rounded-2xl text-center">
                    <span className="block text-[10px] font-semibold text-gray-400 uppercase">Отзывы</span>
                    <span className="text-sm font-black text-indigo-600">{totalReceivedComments}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">О себе</h3>
                <p className="text-xs text-gray-700 leading-relaxed bg-gray-50/80 p-4 rounded-2xl border border-gray-100">
                  {description || 'Описание пока не добавлено. Нажмите кнопку редактирования, чтобы заполнить информацию о себе.'}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Навыки и технологии</h3>
                {skillsList.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">Навыки не указаны.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {skillsList.map((skill, index) => (
                      <span key={index} className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-xl font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-gray-200 p-8 rounded-3xl space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900">Ваши опубликованные работы</h3>
              
              <div className="space-y-3">
                {userProjects.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-4 text-center">У вас пока нет созданных проектов.</p>
                ) : (
                  userProjects.map((project) => (
                    <div key={project.id} className="bg-gray-50/80 border border-gray-100 p-4 rounded-2xl flex items-center justify-between gap-4">
                      <div className="space-y-1 overflow-hidden">
                        <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg">
                          {project.scienceArea || project.science_area || 'Наука'}
                        </span>
                        <h4 className="text-xs font-bold text-gray-900 truncate">{project.title}</h4>
                        <p className="text-[11px] text-gray-500 line-clamp-1">{project.description}</p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Link
                          href={`/projects/${project.id}`}
                          className="px-3 py-2 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-semibold rounded-xl transition-colors shadow-sm inline-block"
                        >
                          Открыть
                        </Link>
                        <button
                          onClick={() => handleDeleteProject(project.id)}
                          className="p-2 bg-white hover:bg-red-50 border border-gray-200 hover:border-red-200 text-gray-400 hover:text-red-500 text-xs rounded-xl transition-colors shadow-sm"
                          title="Удалить проект"
                        >
                          🗑
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        ) : (
          <form onSubmit={handleSave} className="bg-white border border-gray-200 p-8 rounded-3xl space-y-5 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-bold text-gray-900">Редактирование данных</h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-xs text-gray-400 hover:text-gray-600 font-semibold"
              >
                ✕ Отмена
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1.5">Имя / Никнейм</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1.5">Роль / Специализация</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1.5">О себе</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ваши интересы, цели в науке или инженерии..."
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 h-28 resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1.5">Навыки (через запятую)</label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Python, Physics, Rocketry, Electronics"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="submit"
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-indigo-100"
              >
                Сохранить изменения
              </button>
              {saved && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Успешно сохранено!
                </span>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}