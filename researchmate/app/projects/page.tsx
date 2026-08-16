'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

interface Project {
  id: string;
  title: string;
  description: string;
  field: string;
  status: string;
  user_id?: string;
  author_name?: string;
}

export default function ProjectsPage() {
  const supabase = createClient();
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserName, setCurrentUserName] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'mine'>('all');
  
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [field, setField] = useState('');
  const [status, setStatus] = useState('В разработке');

  useEffect(() => {
    const initUserAndProjects = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
        const name = user.user_metadata?.username || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Участник';
        setCurrentUserName(name);
      }
      fetchProjects();
    };

    initUserAndProjects();
  }, [supabase]);

  const fetchProjects = async () => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      const formatted = data.map((item: any) => ({
        id: item.id,
        title: item.title,
        description: item.description || '',
        field: item.field || 'Общее',
        status: item.status || 'В разработке',
        user_id: item.user_id,
        author_name: item.author_name || 'Участник',
      }));
      setProjects(formatted);
    } else if (error) {
      console.error('Ошибка загрузки проектов:', error.message);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const { data: { user } } = await supabase.auth.getUser();
    const authorName = user?.user_metadata?.username || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Участник';

    const { error } = await supabase.from('projects').insert([
      {
        title,
        description,
        field: field.trim() || 'Общее',
        status,
        user_id: user?.id,
        author_name: authorName,
      },
    ]);

    if (!error) {
      setTitle('');
      setDescription('');
      setField('');
      setStatus('В разработке');
      setShowModal(false);
      fetchProjects();
    } else {
      alert('Ошибка при создании проекта: ' + error.message);
    }
  };

  const handleDeleteProject = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm('Вы уверены, что хотите удалить этот проект?')) return;

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id);

    if (!error) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } else {
      alert('Ошибка при удалении: ' + error.message);
    }
  };

  const filteredProjects = projects.filter(proj => {
    const matchesSearch = 
      proj.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      proj.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      proj.field?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      proj.author_name?.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterTab === 'mine') {
      return matchesSearch && proj.user_id === currentUserId;
    }
    return matchesSearch;
  });

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'Готово':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Идея':
        return 'bg-amber-50 text-amber-700 border-amber-100';
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-100';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50/60 to-white text-zinc-900 px-4 sm:px-6 py-6 sm:py-10">
      <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Шапка */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-5 sm:pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 mb-1">Проекты</h1>
            <p className="text-xs text-zinc-500 font-medium">Инженерные разработки, исследования и открытые инновации участников.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="bg-indigo-50/85 border border-indigo-100 px-4 py-2.5 rounded-2xl flex items-center justify-center gap-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
              <span className="text-xs font-bold text-indigo-900">{filteredProjects.length} проектов</span>
            </div>
            
            <button
              onClick={() => setShowModal(true)}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-1.5"
            >
              <span>+</span> Добавить проект
            </button>
          </div>
        </div>

        {/* Фильтры и поиск */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 pb-3">
            <button
              onClick={() => setFilterTab('all')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
                filterTab === 'all' ? 'bg-zinc-900 text-white shadow-sm' : 'bg-zinc-100 text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Все проекты ({projects.length})
            </button>
            <button
              onClick={() => setFilterTab('mine')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
                filterTab === 'mine' ? 'bg-zinc-900 text-white shadow-sm' : 'bg-zinc-100 text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Мои проекты
            </button>
          </div>

          <div className="relative">
            <span className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-zinc-400 text-xs">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по названию, описанию, направлению или автору..."
              className="w-full pl-11 pr-4 py-3 sm:py-3.5 bg-white border border-zinc-200/85 rounded-2xl text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 shadow-sm transition-all"
            />
          </div>
        </div>

        {/* Модальное окно создания проекта */}
        {showModal && (
          <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white border border-zinc-100 p-5 sm:p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h2 className="text-base font-black text-zinc-900">Новый проект</h2>
                <span className="text-[11px] text-zinc-400 bg-zinc-100 px-3 py-1 rounded-xl truncate max-w-[150px]">
                  Автор: <strong className="text-zinc-700">{currentUserName}</strong>
                </span>
              </div>
              
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Название разработки</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Например: Твердотопливный двигатель"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Направление</label>
                    <input
                      type="text"
                      value={field}
                      onChange={(e) => setField(e.target.value)}
                      placeholder="Ракетостроение"
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Статус</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                    >
                      <option value="Идея">Идея</option>
                      <option value="В разработке">В разработке</option>
                      <option value="Готово">Готово</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Описание</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Технические характеристики, компоненты, цели..."
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 h-28 resize-none"
                    required
                  />
                </div>
                
                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 text-xs text-zinc-500 hover:text-zinc-900 font-bold rounded-2xl transition-all"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20"
                  >
                    Опубликовать
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Список проектов */}
        {filteredProjects.length === 0 ? (
          <div className="bg-white border border-zinc-200/70 p-12 sm:p-16 rounded-3xl text-center shadow-sm space-y-2">
            <p className="text-sm font-bold text-zinc-800">
              {projects.length === 0 ? 'Пока нет опубликованных проектов. Создайте первый!' : 'Ничего не найдено по вашему запросу.'}
            </p>
            <p className="text-xs text-zinc-400">Используйте кнопку «Добавить проект» выше.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {filteredProjects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white border border-zinc-200/70 p-5 sm:p-6 rounded-3xl space-y-4 shadow-sm hover:shadow-xl hover:border-indigo-200 transition-all duration-300 flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-zinc-900 group-hover:text-indigo-600 transition-colors truncate">
                      {proj.title}
                    </h3>
                    
                    <div className="flex items-center gap-1.5 flex-wrap flex-shrink-0">
                      <button
                        onClick={() => setSearchQuery(proj.field)}
                        title="Нажмите, чтобы отфильтровать по этому направлению"
                        className="text-[10px] font-semibold text-indigo-700 bg-indigo-50/80 border border-indigo-100 px-2.5 py-1 rounded-xl hover:bg-indigo-100 transition-colors truncate max-w-[140px]"
                      >
                        {proj.field}
                      </button>
                      
                      <span className={`text-[10px] font-semibold border px-2.5 py-1 rounded-xl ${getStatusBadge(proj.status)}`}>
                        {proj.status}
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-xs text-zinc-600 line-clamp-3 leading-relaxed bg-zinc-50/60 p-3.5 rounded-2xl border border-zinc-100">
                    {proj.description}
                  </p>
                </div>
                
                <div className="pt-3 border-t border-zinc-100 mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                      {proj.author_name ? proj.author_name[0].toUpperCase() : 'U'}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-500 truncate">
                      {proj.author_name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {currentUserId && proj.user_id === currentUserId && (
                      <button
                        onClick={(e) => handleDeleteProject(proj.id, e)}
                        className="text-[11px] font-bold text-rose-500 hover:text-rose-700 transition-colors px-3 py-1.5 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-100"
                      >
                        Удалить
                      </button>
                    )}
                    
                    <Link
                      href={`/projects/${proj.id}`}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50/50 hover:bg-indigo-50 rounded-xl"
                    >
                      Подробнее <span>→</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}