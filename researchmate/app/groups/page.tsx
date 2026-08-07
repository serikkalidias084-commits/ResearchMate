'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

interface Group {
  id: string | number;
  name: string;
  description: string;
  created_by: string;
  members: string[];
}

export default function GroupsPage() {
  const supabase = createClient();
  const [groups, setGroups] = useState<Group[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [currentUser, setCurrentUser] = useState('Dis');
  const [currentUserId, setCurrentUserId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      let uName = 'Dis';
      let uId = '';
      if (user) {
        uId = user.id;
        setCurrentUserId(uId);
        uName = user.user_metadata?.username || user.email?.split('@')[0] || 'Dis';
        setCurrentUser(uName);
      }

      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .order('id', { ascending: false });

      if (error) {
        console.error('Ошибка загрузки групп:', error.message);
      } else if (data) {
        setGroups(data);
      }
      setLoading(false);
    }

    loadData();
  }, [supabase]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newGroupPayload = {
      name: title,
      description: description,
      created_by: currentUser,
      members: [currentUser]
    };

    const { data, error } = await supabase
      .from('groups')
      .insert([newGroupPayload])
      .select()
      .single();

    if (error) {
      alert('Ошибка при создании группы: ' + error.message);
      return;
    }

    if (data) {
      setGroups([data, ...groups]);
    }

    setTitle('');
    setDescription('');
    setShowModal(false);
  };

  // Функция вступления в группу
  const handleJoinGroup = async (groupId: string | number, currentMembers: string[] = []) => {
    if (currentMembers.includes(currentUser)) return;

    const updatedMembers = [...currentMembers, currentUser];

    const { error } = await supabase
      .from('groups')
      .update({ members: updatedMembers })
      .eq('id', groupId);

    if (error) {
      alert('Ошибка при вступлении: ' + error.message);
      return;
    }

    setGroups(groups.map(g => g.id === groupId ? { ...g, members: updatedMembers } : g));
  };

  // Функция выхода из группы (с автоудалением, если участников не осталось)
  const handleLeaveGroup = async (groupId: string | number, currentMembers: string[] = []) => {
    const updatedMembers = currentMembers.filter(m => m !== currentUser);

    if (updatedMembers.length === 0) {
      // Если участников больше нет — полностью удаляем группу из Supabase
      const { error } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId);

      if (error) {
        alert('Ошибка при удалении пустой группы: ' + error.message);
        return;
      }

      // Удаляем из локального состояния
      setGroups(groups.filter(g => g.id !== groupId));
    } else {
      // Иначе просто обновляем список участников в базе
      const { error } = await supabase
        .from('groups')
        .update({ members: updatedMembers })
        .eq('id', groupId);

      if (error) {
        alert('Ошибка при выходе из группы: ' + error.message);
        return;
      }

      setGroups(groups.map(g => g.id === groupId ? { ...g, members: updatedMembers } : g));
    }
  };

  const filteredGroups = groups.filter(group =>
    group.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50/60 to-white text-zinc-900 px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Шапка страницы */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-100 pb-6">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-zinc-900 mb-1">Сообщества</h1>
            <p className="text-xs text-zinc-500 font-medium">Закрытые клубы и профильные объединения исследователей.</p>
          </div>
          
          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="bg-indigo-50/80 border border-indigo-100 px-4 py-2.5 rounded-2xl flex items-center gap-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
              <span className="text-xs font-bold text-indigo-900">{filteredGroups.length} клубов</span>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20 flex-shrink-0"
            >
              + Создать клуб
            </button>
          </div>
        </div>

        {/* Строка поиска */}
        <div className="relative">
          <span className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-zinc-400 text-xs">
            🔍
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по сообществам и клубам..."
            className="w-full pl-11 pr-4 py-3.5 bg-white border border-zinc-200/80 rounded-2xl text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 shadow-sm transition-all"
          />
        </div>

        {/* Модальное окно создания клуба */}
        {showModal && (
          <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white border border-zinc-200 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
              <div>
                <h2 className="text-lg font-black tracking-tight text-zinc-900">Новое сообщество</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Создайте пространство для совместной работы и обсуждений.</p>
              </div>
              
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Название клуба</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Например: Клуб физиков"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Описание</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Цели и задачи объединения..."
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 h-28 resize-none transition-all"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 text-xs text-zinc-500 hover:text-zinc-900 font-bold rounded-2xl transition-all"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl shadow-md shadow-indigo-600/20 transition-all"
                  >
                    Создать клуб
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Список клубов */}
        {loading ? (
          <div className="text-center py-20 text-xs text-zinc-400 font-medium">Загрузка клубов...</div>
        ) : filteredGroups.length === 0 ? (
          <div className="bg-white border border-zinc-200/70 p-16 rounded-3xl text-center shadow-sm space-y-4">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl mx-auto flex items-center justify-center font-bold text-base shadow-sm">
              👥
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-zinc-900">
                {groups.length === 0 ? 'Нет активных сообществ' : 'Сообщества не найдены'}
              </p>
              <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                {groups.length === 0 
                  ? 'Создайте первое сообщество с помощью кнопки выше, чтобы начать совместные обсуждения.' 
                  : 'Попробуйте изменить поисковый запрос.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredGroups.map((group) => {
              const membersList = Array.isArray(group.members) ? group.members : [];
              const isMember = membersList.includes(currentUser);

              return (
                <div
                  key={group.id}
                  className="bg-white border border-zinc-200/70 p-6 rounded-3xl space-y-4 shadow-sm hover:shadow-xl hover:border-indigo-200 transition-all duration-300 flex flex-col justify-between group"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-bold text-base shadow-md shadow-indigo-500/20 flex-shrink-0 group-hover:scale-105 transition-transform">
                          {group.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-zinc-900 group-hover:text-indigo-600 transition-colors">
                            {group.name}
                          </h3>
                          <p className="text-[11px] text-zinc-400 font-medium mt-0.5">Основатель: {group.created_by || 'Не указан'}</p>
                        </div>
                      </div>

                      <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-xl border border-indigo-100 flex-shrink-0">
                        {membersList.length} участн.
                      </span>
                    </div>

                    <p className="text-xs text-zinc-600 line-clamp-3 leading-relaxed bg-zinc-50/60 p-3.5 rounded-2xl border border-zinc-100">
                      {group.description || 'Описание клуба пока не заполнено.'}
                    </p>
                  </div>

                  {/* Кнопки управления участием */}
                  <div className="pt-2 flex items-center justify-between border-t border-zinc-100 mt-4">
                    {isMember ? (
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2.5">
                          <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
                            ✓ Вы участник
                          </span>
                          <button
                            onClick={() => handleLeaveGroup(group.id, membersList)}
                            className="text-[11px] font-bold text-zinc-400 hover:text-red-600 transition-colors px-2 py-1"
                            title="Покинуть группу"
                          >
                            Покинуть
                          </button>
                        </div>
                        <Link
                          href={`/groups/${group.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                        >
                          <span>Войти в чат</span>
                          <span>→</span>
                        </Link>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleJoinGroup(group.id, membersList)}
                        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20 text-center"
                      >
                        Присоединиться
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}