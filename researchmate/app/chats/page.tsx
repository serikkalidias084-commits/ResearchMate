'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface Chat {
  id: string;
  user1_id: string;
  user2_id: string;
  updated_at: string;
  otherUser?: {
    id: string;
    name?: string;
    username?: string;
    role?: string;
  };
}

interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  file_url?: string;
  file_type?: string;
  created_at: string;
}

function formatMessageDate(dateString: string) {
  const messageDate = new Date(dateString);
  const today = new Date();
  
  const isToday = messageDate.toDateString() === today.toDateString();
  
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const isYesterday = messageDate.toDateString() === yesterday.toDateString();
  
  if (isToday) return 'Сегодня';
  if (isYesterday) return 'Вчера';
  
  return messageDate.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: messageDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
  });
}

function formatMessageTime(dateString: string) {
  const messageDate = new Date(dateString);
  return messageDate.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function ChatsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetUserId = searchParams.get('with');
  
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Статус онлайн собеседника
  const [isOtherUserOnline, setIsOtherUserOnline] = useState(false);

  // Редактирование сообщений
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);

  // Локально скрытые сообщения (для удаления у себя)
  const [hiddenMessageIds, setHiddenMessageIds] = useState<string[]>([]);
  
  // Модальное окно подтверждения удаления
  const [deleteModalMessage, setDeleteModalMessage] = useState<Message | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fullscreenMedia, setFullscreenMedia] = useState<{ url: string; type: string } | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Инициализация пользователя и чатов
  useEffect(() => {
    async function initChats() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      setCurrentUserId(user.id);

      const savedHidden = localStorage.getItem(`hidden_msgs_${user.id}`);
      if (savedHidden) {
        try {
          setHiddenMessageIds(JSON.parse(savedHidden));
        } catch (e) {}
      }

      const { data: chatsData, error } = await supabase
        .from('chats')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Error loading chats:', error.message);
        setLoading(false);
        return;
      }

      let enrichedChats: Chat[] = await Promise.all(
        (chatsData || []).map(async (chat) => {
          const otherId = chat.user1_id === user.id ? chat.user2_id : chat.user1_id;
          const { data: profile } = await supabase
            .from('profiles')
            .select('id, name, username, role')
            .eq('id', otherId)
            .single();

          return {
            ...chat,
            otherUser: profile || { id: otherId, name: 'Участник', role: 'Исследователь' }
          };
        })
      );

      const uniqueChatsMap = new Map<string, Chat>();
      for (const chat of enrichedChats) {
        const otherId = chat.otherUser?.id;
        if (otherId && !uniqueChatsMap.has(otherId)) {
          uniqueChatsMap.set(otherId, chat);
        }
      }
      let finalChats = Array.from(uniqueChatsMap.values());

      setChats(finalChats);

      if (targetUserId && targetUserId !== user.id) {
        let existingChat = finalChats.find(
          c => c.user1_id === targetUserId || c.user2_id === targetUserId
        );

        if (!existingChat) {
          const { data: directCheck } = await supabase
            .from('chats')
            .select('*')
            .or(`and(user1_id.eq.${user.id},user2_id.eq.${targetUserId}),and(user1_id.eq.${targetUserId},user2_id.eq.${user.id})`)
            .maybeSingle();

          if (directCheck) {
            const otherId = directCheck.user1_id === user.id ? directCheck.user2_id : directCheck.user1_id;
            const { data: profile } = await supabase
              .from('profiles')
              .select('id, name, username, role')
              .eq('id', otherId)
              .single();

            existingChat = {
              ...directCheck,
              otherUser: profile || { id: otherId, name: 'Участник', role: 'Исследователь' }
            };
            setChats(prev => [existingChat!, ...prev.filter(c => c.otherUser?.id !== otherId)]);
          } else {
            const { data: newChatData, error: createError } = await supabase
              .from('chats')
              .insert({
                user1_id: user.id,
                user2_id: targetUserId,
              })
              .select()
              .single();

            if (createError) {
              console.error('Error creating chat:', createError.message);
            } else if (newChatData) {
              const { data: profile } = await supabase
                .from('profiles')
                .select('id, name, username, role')
                .eq('id', targetUserId)
                .single();

              existingChat = {
                ...newChatData,
                otherUser: profile || { id: targetUserId, name: 'Участник', role: 'Исследователь' }
              };
              setChats(prev => [existingChat!, ...prev.filter(c => c.otherUser?.id !== targetUserId)]);
            }
          }
        }

        if (existingChat) {
          setActiveChat(existingChat);
        }
      } 
      // На десктопе можно сразу выбирать первый чат, на мобилке лучше оставлять список пустым по умолчанию, чтобы пользователь сначала выбрал чат
      else if (finalChats.length > 0 && !activeChat && window.innerWidth >= 768) {
        setActiveChat(finalChats[0]);
      }

      setLoading(false);
    }

    initChats();
  }, [router, supabase, targetUserId]);

  // Трекер статуса "В сети" через Supabase Presence
  useEffect(() => {
    if (!currentUserId) return;

    const presenceChannel = supabase.channel('online-users', {
      config: {
        presence: {
          key: currentUserId,
        },
      },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const otherId = activeChat?.otherUser?.id;
        if (otherId) {
          const isOnline = Object.keys(state).includes(otherId);
          setIsOtherUserOnline(isOnline);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(presenceChannel);
    };
  }, [currentUserId, activeChat, supabase]);

  // Загрузка сообщений и подписка на изменения в реальном времени
  useEffect(() => {
    if (!activeChat) return;
    const chatId = activeChat.id;

    async function loadMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });

      if (data) {
        setMessages(data);
      }
    }

    loadMessages();

    const channel = supabase
      .channel(`chat-${chatId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          setMessages(prev => {
            if (prev.some(m => m.id === (payload.new as Message).id)) return prev;
            return [...prev, payload.new as Message];
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          setMessages(prev =>
            prev.map(m => (m.id === (payload.new as Message).id ? (payload.new as Message) : m))
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          setMessages(prev => prev.filter(m => m.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeChat, supabase]);

  const hideMessageLocally = (messageId: string) => {
    const updated = [...hiddenMessageIds, messageId];
    setHiddenMessageIds(updated);
    if (currentUserId) {
      localStorage.setItem(`hidden_msgs_${currentUserId}`, JSON.stringify(updated));
    }
    setDeleteModalMessage(null);
    showToast('Сообщение удалено у вас');
  };

  const handleDeleteForEveryone = async (messageId: string) => {
    setDeleteModalMessage(null);
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      if (error) {
        showToast('Ошибка удаления: ' + error.message);
      } else {
        setMessages(prev => prev.filter(m => m.id !== messageId));
        showToast('Сообщение удалено у всех');
      }
    } catch (err: any) {
      showToast('Ошибка: ' + err.message);
    }
  };

  const handleTrashClick = (msg: Message) => {
    setDeleteModalMessage(msg);
  };

  const handleEditClick = (msg: Message) => {
    setEditingMessageId(msg.id);
    setNewMessage(msg.content);
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setNewMessage('');
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        await sendAudioMessage(audioFile);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      showToast('Нет доступа к микрофону');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      audioChunksRef.current = [];
      showToast('Запись отменена');
    }
  };

  const sendAudioMessage = async (audioFile: File) => {
    if (!activeChat || !currentUserId) return;
    setIsUploading(true);
    let fileUrl = '';

    try {
      const fileName = `voice_${Math.random().toString(36).substring(2)}_${Date.now()}.webm`;
      const filePath = `chats/${activeChat.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('chat-files')
        .upload(filePath, audioFile);

      if (!uploadError) {
        const { data: publicURLData } = supabase.storage
          .from('chat-files')
          .getPublicUrl(filePath);
        fileUrl = publicURLData.publicUrl;
      } else {
        fileUrl = URL.createObjectURL(audioFile);
      }

      const { data, error } = await supabase
        .from('messages')
        .insert({
          chat_id: activeChat.id,
          sender_id: currentUserId,
          content: '🎤 Голосовое сообщение',
          file_url: fileUrl,
          file_type: 'audio',
        })
        .select()
        .single();

      if (error) {
        showToast('Ошибка отправки аудио: ' + error.message);
      } else if (data) {
        setMessages(prev => {
          if (prev.some(m => m.id === data.id)) return prev;
          return [...prev, data];
        });
      }
    } catch (err: any) {
      showToast('Ошибка: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || !activeChat || !currentUserId) return;

    setIsUploading(true);

    try {
      if (editingMessageId) {
        const { error } = await supabase
          .from('messages')
          .update({ content: newMessage.trim() })
          .eq('id', editingMessageId);

        if (error) {
          showToast('Ошибка редактирования: ' + error.message);
        } else {
          setMessages(prev =>
            prev.map(m => (m.id === editingMessageId ? { ...m, content: newMessage.trim() } : m))
          );
          setEditingMessageId(null);
          setNewMessage('');
          showToast('Сообщение изменено');
        }
        setIsUploading(false);
        return;
      }

      let fileUrl = '';
      let fileType = '';

      if (selectedFile) {
        fileType = selectedFile.type.startsWith('image/') ? 'image' :
                   selectedFile.type.startsWith('video/') ? 'video' :
                   selectedFile.type.startsWith('audio/') ? 'audio' : 'file';

        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `chats/${activeChat.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('chat-files')
          .upload(filePath, selectedFile);

        if (!uploadError) {
          const { data: publicURLData } = supabase.storage
            .from('chat-files')
            .getPublicUrl(filePath);
          fileUrl = publicURLData.publicUrl;
        } else {
          fileUrl = URL.createObjectURL(selectedFile);
        }
      }

      const { data, error } = await supabase
        .from('messages')
        .insert({
          chat_id: activeChat.id,
          sender_id: currentUserId,
          content: newMessage.trim(),
          file_url: fileUrl || null,
          file_type: fileType || null,
        })
        .select()
        .single();

      if (error) {
        showToast('Ошибка отправки сообщения: ' + error.message);
      } else if (data) {
        setNewMessage('');
        setSelectedFile(null);
        setMessages(prev => {
          if (prev.some(m => m.id === data.id)) return prev;
          return [...prev, data];
        });
      }
    } catch (err: any) {
      showToast('Ошибка: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-xs font-mono text-zinc-400">
        Загрузка чатов...
      </div>
    );
  }

  const filteredChats = chats.filter(chat => {
    const name = chat.otherUser?.name || chat.otherUser?.username || '';
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const activeOtherName = activeChat?.otherUser?.name || activeChat?.otherUser?.username || 'Собеседник';
  const visibleMessages = messages.filter(msg => !hiddenMessageIds.includes(msg.id));

  let lastDateLabel = '';

  const isMeAuthor = deleteModalMessage ? deleteModalMessage.sender_id === currentUserId : false;
  const messageAgeHours = deleteModalMessage 
    ? (Date.now() - new Date(deleteModalMessage.created_at).getTime()) / (1000 * 60 * 60) 
    : 0;
  const canDeleteForEveryone = isMeAuthor && messageAgeHours <= 1;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50/60 to-white text-zinc-900 px-2 sm:px-6 py-4 sm:py-8 relative">
      
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-zinc-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 border border-zinc-800">
          <span className="text-indigo-400">✦</span>
          <span>{toast}</span>
        </div>
      )}

      {deleteModalMessage && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-2xl max-w-sm w-full p-6 space-y-5">
            <div className="space-y-1 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-base mb-3 shadow-sm border border-indigo-100">
                🗑️
              </div>
              <h3 className="text-sm font-black text-zinc-900">Удаление сообщения</h3>
              <p className="text-xs text-zinc-500 font-medium">
                {canDeleteForEveryone 
                  ? 'Выберите способ удаления этого сообщения' 
                  : 'Это сообщение можно удалить только у себя (прошло более 1 часа)'}
              </p>
            </div>

            <div className="space-y-2">
              {canDeleteForEveryone && (
                <button
                  onClick={() => handleDeleteForEveryone(deleteModalMessage.id)}
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs transition-all shadow-md shadow-indigo-600/20"
                >
                  Удалить у всех
                </button>
              )}
              <button
                onClick={() => hideMessageLocally(deleteModalMessage.id)}
                className="w-full py-3 px-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-2xl font-bold text-xs transition-all"
              >
                Удалить только у меня
              </button>
              <button
                onClick={() => setDeleteModalMessage(null)}
                className="w-full py-2.5 px-4 bg-transparent hover:bg-zinc-50 text-zinc-400 hover:text-zinc-600 rounded-2xl font-bold text-xs transition-all"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {fullscreenMedia && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button
            onClick={() => setFullscreenMedia(null)}
            className="absolute top-6 left-6 z-50 flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl backdrop-blur-md transition font-bold text-xs border border-white/10 shadow-lg"
          >
            <span>←</span> Назад
          </button>

          {fullscreenMedia.type === 'video' ? (
            <video src={fullscreenMedia.url} controls autoPlay className="max-h-[90vh] max-w-[90vw] rounded-2xl shadow-2xl" />
          ) : (
            <img src={fullscreenMedia.url} alt="Fullscreen" className="max-h-[90vh] max-w-[90vw] object-contain rounded-2xl shadow-2xl" />
          )}
        </div>
      )}

      <div className="max-w-5xl mx-auto space-y-6">
        
        <div className="border-b border-zinc-100 pb-5 hidden sm:block">
          <h1 className="text-3xl font-black tracking-tight text-zinc-900 mb-1">Сообщения</h1>
          <p className="text-xs text-zinc-500 font-medium">Ваши личные диалоги с исследователями и участниками.</p>
        </div>

        {/* Адаптивный блок сетки: на мобилках отображается либо список, либо активный чат */}
        <div className="grid grid-cols-1 md:grid-cols-3 bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden min-h-[80vh] sm:min-h-[550px]">
          
          {/* Колонка списка чатов */}
          <div className={`border-r border-zinc-100 p-4 space-y-4 flex flex-col ${activeChat ? 'hidden md:flex' : 'flex'}`}>
            <input
              type="text"
              placeholder="Поиск по чатам..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200/80 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />

            <div className="space-y-1.5 overflow-y-auto flex-1">
              {filteredChats.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-8">Нет активных чатов</p>
              ) : (
                filteredChats.map((chat) => {
                  const name = chat.otherUser?.name || chat.otherUser?.username || 'Участник';
                  const isSelected = activeChat?.id === chat.id;

                  return (
                    <button
                      key={chat.id}
                      onClick={() => setActiveChat(chat)}
                      className={`w-full text-left p-3 rounded-2xl transition-all flex items-center gap-3 ${
                        isSelected ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-zinc-50 border border-transparent'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0 shadow-sm">
                        {name.charAt(0).toUpperCase()}
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="text-xs font-bold text-zinc-900 truncate">{name}</h4>
                        <p className="text-[10px] text-zinc-500">{chat.otherUser?.role || 'Исследователь'}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Колонка активного чата */}
          <div className={`col-span-2 flex-col bg-zinc-50/30 ${activeChat ? 'flex' : 'hidden md:flex'}`}>
            {activeChat ? (
              <>
                <div className="p-4 bg-white border-b border-zinc-100 flex items-center gap-3">
                  {/* Кнопка «Назад» для мобильных устройств */}
                  <button
                    onClick={() => setActiveChat(null)}
                    className="md:hidden p-2 -ml-2 text-zinc-600 hover:bg-zinc-100 rounded-xl transition-all font-bold text-sm"
                    title="Назад к списку"
                  >
                    ←
                  </button>

                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs relative flex-shrink-0">
                    {activeOtherName.charAt(0).toUpperCase()}
                    {isOtherUserOnline && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
                    )}
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="text-xs font-bold text-zinc-900 truncate">{activeOtherName}</h3>
                    <p className="text-[10px] text-zinc-500 flex items-center gap-1.5">
                      {isOtherUserOnline ? (
                        <span className="text-emerald-600 font-semibold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span> В сети
                        </span>
                      ) : (
                        <span>{activeChat.otherUser?.role || 'Исследователь'}</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-3 flex flex-col">
                  {visibleMessages.length === 0 ? (
                    <div className="m-auto text-center py-10 space-y-1">
                      <p className="text-xs text-zinc-400">Здесь пока нет сообщений. Напишите первое!</p>
                    </div>
                  ) : (
                    visibleMessages.map((msg) => {
                      const isMe = msg.sender_id === currentUserId;
                      const dateLabel = formatMessageDate(msg.created_at);
                      const showDateHeader = dateLabel !== lastDateLabel;
                      lastDateLabel = dateLabel;

                      return (
                        <div key={msg.id} className="space-y-2 w-full flex flex-col">
                          {showDateHeader && (
                            <div className="flex justify-center my-2">
                              <span className="px-3 py-1 bg-white border border-zinc-200/80 text-zinc-500 rounded-full text-[10px] font-medium shadow-sm">
                                {dateLabel}
                              </span>
                            </div>
                          )}
                          <div className={`group relative max-w-[85%] sm:max-w-[75%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed flex flex-col gap-1.5 ${
                            isMe
                              ? 'ml-auto bg-indigo-600 text-white rounded-br-none shadow-sm'
                              : 'mr-auto bg-white border border-zinc-200/80 text-zinc-900 rounded-bl-none shadow-sm'
                          }`}>
                            
                            {isMe && (
                              <div className="absolute -top-2 -left-14 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white border border-zinc-200 rounded-lg shadow-sm p-0.5">
                                <button
                                  onClick={() => handleEditClick(msg)}
                                  className="p-1 text-zinc-500 hover:text-indigo-600 rounded text-[10px]"
                                  title="Редактировать"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => handleTrashClick(msg)}
                                  className="p-1 text-zinc-500 hover:text-rose-600 rounded text-[10px]"
                                  title="Удалить"
                                >
                                  🗑️
                                </button>
                              </div>
                            )}

                            {msg.content && <span className="break-words">{msg.content}</span>}

                            {msg.file_url && (
                              <div className="mt-1">
                                {msg.file_type === 'image' && (
                                  <img 
                                    src={msg.file_url} 
                                    alt="attachment" 
                                    className="max-h-48 rounded-xl object-cover cursor-pointer hover:opacity-90" 
                                    onClick={() => setFullscreenMedia({ url: msg.file_url!, type: 'image' })} 
                                  />
                                )}
                                {msg.file_type === 'video' && (
                                  <video 
                                    src={msg.file_url} 
                                    controls 
                                    className="max-h-48 rounded-xl cursor-pointer" 
                                    onClick={() => setFullscreenMedia({ url: msg.file_url!, type: 'video' })} 
                                  />
                                )}
                                {msg.file_type === 'audio' && (
                                  <audio src={msg.file_url} controls className="w-full h-8" />
                                )}
                                {msg.file_type === 'file' && (
                                  <a href={msg.file_url} target="_blank" rel="noreferrer" className={`underline font-bold ${isMe ? 'text-white' : 'text-indigo-600'}`}>
                                    📄 Скачать файл
                                  </a>
                                )}
                              </div>
                            )}

                            <span className={`text-[9px] self-end font-medium ${isMe ? 'text-indigo-200' : 'text-zinc-400'}`}>
                              {formatMessageTime(msg.created_at)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {selectedFile && (
                  <div className="px-4 py-2 bg-indigo-50/60 border-t border-indigo-100 flex items-center justify-between text-xs">
                    <span className="text-indigo-700 font-medium truncate">📎 Прикреплен файл: {selectedFile.name}</span>
                    <button onClick={() => setSelectedFile(null)} className="text-rose-500 font-bold px-2">✕</button>
                  </div>
                )}

                {editingMessageId && (
                  <div className="px-4 py-2 bg-amber-50 border-t border-amber-100 flex items-center justify-between text-xs">
                    <span className="text-amber-800 font-bold">✏️ Редактирование сообщения</span>
                    <button onClick={cancelEditing} className="text-zinc-500 hover:text-zinc-800 font-bold px-2">Отмена ✕</button>
                  </div>
                )}

                {isRecording ? (
                  <div className="p-3 bg-red-50 border-t border-red-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
                      <span className="text-xs font-bold text-red-600">
                        Запись: {Math.floor(recordingTime / 60)}:{('0' + (recordingTime % 60)).slice(-2)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={cancelRecording}
                        className="px-3 py-1.5 bg-white hover:bg-zinc-100 text-zinc-600 text-xs font-bold rounded-xl border border-zinc-200 transition-all"
                      >
                        Отмена
                      </button>
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
                      >
                        Отправить
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-zinc-100 flex items-center gap-2">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setSelectedFile(e.target.files[0]);
                        }
                      }} 
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 text-zinc-400 hover:text-indigo-600 hover:bg-zinc-50 rounded-xl transition-all"
                      title="Прикрепить файл"
                    >
                      📎
                    </button>

                    <input
                      type="text"
                      placeholder={editingMessageId ? "Измените сообщение..." : "Введите сообщение..."}
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="flex-1 px-4 py-3 bg-zinc-50 border border-zinc-200/80 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                    />

                    <button
                      type="button"
                      onClick={startRecording}
                      className="p-2 text-zinc-400 hover:text-red-600 hover:bg-zinc-50 rounded-xl transition-all"
                      title="Записать голосовое сообщение"
                    >
                      🎤
                    </button>

                    <button
                      type="submit"
                      disabled={isUploading}
                      className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50"
                    >
                      {isUploading ? '...' : editingMessageId ? 'Сохранить' : 'Отправить'}
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="m-auto text-center space-y-2 p-6 hidden md:block">
                <p className="text-sm font-bold text-zinc-800">Выберите чат</p>
                <p className="text-xs text-zinc-400">Или перейдите в профиль исследователя и нажмите «Написать».</p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}

export default function ChatsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center text-xs font-mono text-zinc-400">Загрузка чатов...</div>}>
      <ChatsContent />
    </Suspense>
  );
}