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
      <div className="min-h-screen bg-white flex items-center justify-center text-xs font-mono text-zinc-400">
        Загрузка профиля...
      </div>
    );
  }

  const skillsList = skillsInput.split(',').map(s => s.trim()).filter(Boolean);
  const totalReceivedComments = userProjects.reduce((acc, p) => acc + (p.comments?.length || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50/60 to-white text-zinc-900 px-4 sm:px-6 py-6 sm:py-10">
      <div className="max-w-2xl mx-auto space-y-6 sm:space-y-8">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-5 sm:pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 mb-1">Мой профиль</h1>
            <p className="text-xs text-zinc-500 font-medium">Управление вашими личными данными и карточкой участника.</p>
          </div>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-2.5 bg-indigo-50/80 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-2xl transition-all shadow-sm self-start sm:self-auto border border-indigo-100"
            >
              ✏️ Редактировать профиль
            </button>
          )}
        </div>

        {!isEditing ? (
          <>
            <div className="bg-white border border-zinc-200/70 p-5 sm:p-8 rounded-3xl space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 overflow-hidden">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-bold text-xl sm:text-2xl shadow-md shadow-indigo-500/20 flex-shrink-0">
                    {username ? username.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="overflow-hidden">
                    <h2 className="text-base sm:text-lg font-bold text-zinc-900 truncate">{username || 'Без имени'}</h2>
                    <p className="text-xs font-semibold text-indigo-600 mt-0.5 truncate">{role}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
                  <div className="bg-zinc-50/80 border border-zinc-100 px-4 py-2.5 rounded-2xl text-center">
                    <span className="block text-[10px] font-semibold text-zinc-400 uppercase">Проекты</span>
                    <span className="text-sm font-black text-indigo-600">{userProjects.length}</span>
                  </div>
                  <div className="bg-zinc-50/80 border border-zinc-100 px-4 py-2.5 rounded-2xl text-center">
                    <span className="block text-[10px] font-semibold text-zinc-400 uppercase">Отзывы</span>
                    <span className="text-sm font-black text-indigo-600">{totalReceivedComments}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">О себе</h3>
                <p className="text-xs text-zinc-700 leading-relaxed bg-zinc-50/60 p-4 rounded-2xl border border-zinc-100">
                  {description || 'Описание пока не добавлено. Нажмите кнопку редактирования, чтобы заполнить информацию о себе.'}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Навыки и технологии</h3>
                {skillsList.length === 0 ? (
                  <p className="text-xs text-zinc-400 italic">Навыки не указаны.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {skillsList.map((skill, index) => (
                      <span key={index} className="text-[11px] bg-indigo-50/60 text-indigo-700 px-3 py-1.5 rounded-xl font-medium border border-indigo-100/50 truncate max-w-[150px]">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-zinc-200/70 p-5 sm:p-8 rounded-3xl space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-zinc-900">Ваши опубликованные работы</h3>
              
              <div className="space-y-3">
                {userProjects.length === 0 ? (
                  <p className="text-xs text-zinc-400 italic py-6 text-center">У вас пока нет созданных проектов.</p>
                ) : (
                  userProjects.map((project) => (
                    <div key={project.id} className="bg-zinc-50/60 border border-zinc-100 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 overflow-hidden">
                        <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100/50 inline-block">
                          {project.scienceArea || project.science_area || 'Наука'}
                        </span>
                        <h4 className="text-xs font-bold text-zinc-900 truncate">{project.title}</h4>
                        <p className="text-[11px] text-zinc-500 line-clamp-1">{project.description}</p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 pt-1 sm:pt-0">
                        <Link
                          href={`/projects/${project.id}`}
                          className="px-3.5 py-2 bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 text-xs font-bold rounded-xl transition-colors shadow-sm inline-block"
                        >
                          Открыть
                        </Link>
                        <button
                          onClick={() => handleDeleteProject(project.id)}
                          className="p-2 bg-white hover:bg-rose-50 border border-zinc-200 hover:border-rose-200 text-zinc-400 hover:text-rose-500 text-xs rounded-xl transition-colors shadow-sm"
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
          <form onSubmit={handleSave} className="bg-white border border-zinc-200/70 p-5 sm:p-8 rounded-3xl space-y-5 shadow-sm animate-in fade-in duration-200">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-bold text-zinc-900">Редактирование данных</h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-xs text-zinc-400 hover:text-zinc-600 font-bold"
              >
                ✕ Отмена
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Имя / Никнейм</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Роль / Специализация</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">О себе</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ваши интересы, цели в науке или инженерии..."
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 h-28 resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Навыки (через запятую)</label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Python, Physics, Rocketry, Electronics"
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20"
              >
                Сохранить изменения
              </button>
              {saved && (
                <span className="text-xs font-bold text-emerald-600">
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