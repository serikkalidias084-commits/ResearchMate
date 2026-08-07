'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

interface BannedUser {
  user_id: string;
  count: number;
  banned_until?: string | null;
  permanent?: boolean;
}

interface Group {
  id: string | number;
  name: string;
  description?: string;
  created_by?: string;
  owner?: string;
  members?: string[];
  banned_users?: BannedUser[];
}

interface Message {
  id: string;
  group_id: string;
  user_id: string;
  username: string;
  content: string;
  file_url?: string;
  file_type?: string;
  created_at: string;
}

function formatMessageTime(dateString: string) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isToday) {
    return `сегодня в ${timeStr}`;
  } else if (isYesterday) {
    return `вчера в ${timeStr}`;
  } else {
    const dayMonth = date.toLocaleDateString([], { day: 'numeric', month: 'short' });
    return `${dayMonth} в ${timeStr}`;
  }
}

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const groupId = params.id as string;

  const [group, setGroup] = useState<Group | null>(null);
  const [currentUser, setCurrentUser] = useState<string>('Аноним');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const [fullscreenMedia, setFullscreenMedia] = useState<{ url: string; type: string } | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isMembersOpen, setIsMembersOpen] = useState(true);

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

  useEffect(() => {
    async function loadData() {
      if (!groupId) return;

      try {
        const { data: { user } } = await supabase.auth.getUser();
        let uName = 'Пользователь';
        let uId = '';
        if (user) {
          uId = user.id;
          setCurrentUserId(uId);
          uName = user.user_metadata?.username || user.email?.split('@')[0] || 'Пользователь';
          setCurrentUser(uName);
        }

        const { data: groupData, error: groupError } = await supabase
          .from('groups')
          .select('*')
          .eq('id', groupId)
          .maybeSingle();

        if (groupError || !groupData) {
          setLoading(false);
          return;
        }

        setGroup(groupData);

        const { data: msgData, error: msgError } = await supabase
          .from('group_messages')
          .select('*')
          .eq('group_id', groupId)
          .order('created_at', { ascending: true });

        if (!msgError && msgData) {
          setMessages(msgData);
        }
      } catch (err) {
        console.error('Ошибка загрузки:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();

    const channel = supabase
      .channel(`room_${groupId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_messages',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((msg) => msg.id === newMessage.id)) return prev;
            return [...prev, newMessage];
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'group_messages',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => {
          const deletedId = payload.old.id;
          setMessages((prev) => prev.filter((msg) => msg.id !== deletedId));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [groupId, supabase]);

  const handleMemberClick = async (memberName: string) => {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', memberName)
        .maybeSingle();

      if (data?.id) {
        router.push(`/researchers/${data.id}`);
      } else {
        router.push(`/researchers/${memberName}`);
      }
    } catch {
      router.push(`/researchers/${memberName}`);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    try {
      const { error } = await supabase
        .from('group_messages')
        .delete()
        .eq('id', msgId);

      if (error) {
        showToast('Ошибка удаления: ' + error.message);
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
        showToast('Сообщение удалено');
      }
    } catch (err: any) {
      showToast('Ошибка: ' + err.message);
    }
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
    } catch {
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
    setIsUploading(true);

    try {
      const fileExt = 'webm';
      const fileName = `voice_${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
      const filePath = `${groupId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('chat-files')
        .upload(filePath, audioFile);

      if (uploadError) {
        showToast('Ошибка загрузки аудио в хранилище: ' + uploadError.message);
        setIsUploading(false);
        return;
      }

      const { data: publicURLData } = supabase.storage
        .from('chat-files')
        .getPublicUrl(filePath);
      
      const fileUrl = publicURLData.publicUrl;

      const newMessage = {
        group_id: groupId,
        user_id: currentUserId || 'guest',
        username: currentUser,
        content: '🎤 Голосовое сообщение',
        file_url: fileUrl,
        file_type: 'audio',
      };

      const { data, error } = await supabase
        .from('group_messages')
        .insert([newMessage])
        .select()
        .single();

      if (error) {
        showToast('Ошибка отправки аудио: ' + error.message);
      } else if (data) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.id)) return prev;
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
    if (!messageText.trim() && !selectedFile) return;

    setIsUploading(true);
    let fileUrl = '';
    let fileType = '';

    try {
      if (selectedFile) {
        fileType = selectedFile.type.startsWith('image/') ? 'image' :
                   selectedFile.type.startsWith('video/') ? 'video' :
                   selectedFile.type.startsWith('audio/') ? 'audio' : 'file';

        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `${groupId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('chat-files')
          .upload(filePath, selectedFile);

        if (uploadError) {
          showToast('Ошибка загрузки файла: ' + uploadError.message);
          setIsUploading(false);
          return;
        }

        const { data: publicURLData } = supabase.storage
          .from('chat-files')
          .getPublicUrl(filePath);
        fileUrl = publicURLData.publicUrl;
      }

      const newMessage = {
        group_id: groupId,
        user_id: currentUserId || 'guest',
        username: currentUser,
        content: messageText.trim(),
        file_url: fileUrl || null,
        file_type: fileType || null,
      };

      const { data, error } = await supabase
        .from('group_messages')
        .insert([newMessage])
        .select()
        .single();

      if (error) {
        showToast('Ошибка отправки: ' + error.message);
      } else if (data) {
        setMessageText('');
        setSelectedFile(null);
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.id)) return prev;
          return [...prev, data];
        });
      }
    } catch (err: any) {
      showToast('Ошибка: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!confirm('Вы уверены, что хотите удалить эту группу?')) return;
    await supabase.from('groups').delete().eq('id', groupId);
    router.push('/groups');
  };

  const handleLeaveGroup = async () => {
    if (!group) return;
    const members = Array.isArray(group.members) ? group.members : [];
    const updatedMembers = members.filter(m => m !== currentUser && m !== currentUserId);

    if (updatedMembers.length === 0) {
      const { error } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId);

      if (error) {
        showToast('Ошибка при удалении пустой группы: ' + error.message);
        return;
      }
    } else {
      const { error } = await supabase
        .from('groups')
        .update({ members: updatedMembers })
        .eq('id', groupId);

      if (error) {
        showToast('Ошибка при выходе: ' + error.message);
        return;
      }
    }

    router.push('/groups');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-xs text-zinc-400 font-medium">
        Загрузка группы...
      </div>
    );
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-white text-zinc-600 flex items-center justify-center text-xs flex-col gap-3 font-medium">
        <p>Группа не найдена.</p>
        <Link href="/groups" className="text-indigo-600 hover:underline font-bold">← Назад к сообществам</Link>
      </div>
    );
  }

  const members = Array.isArray(group.members) ? group.members : [];
  const creatorField = group.created_by || group.owner || '';
  const isCreator = 
    creatorField === currentUser || 
    creatorField === currentUserId || 
    (members.length > 0 && (members[0] === currentUser || members[0] === currentUserId));

  return (
    <div className="min-h-screen bg-zinc-50/50 text-zinc-900 p-4 sm:p-6 flex flex-col items-center relative">
      
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-zinc-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 border border-zinc-800">
          <span className="text-indigo-400">✦</span>
          <span>{toast}</span>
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

      <div className="max-w-3xl w-full space-y-4">
        
        <button
          onClick={() => router.push('/groups')}
          className="px-3.5 py-1.5 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-bold rounded-xl border border-zinc-200 transition-all shadow-sm flex items-center gap-1.5 w-fit"
        >
          <span>←</span> Назад
        </button>

        <div className="bg-white border border-zinc-200/80 p-5 rounded-2xl space-y-4 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg shadow-sm border border-indigo-100/50">
                {group.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-sm font-bold text-zinc-900">{group.name}</h1>
                <p className="text-[11px] text-zinc-500 font-medium">
                  {members.length || 1} участн. • <span className="font-bold text-indigo-600">{isCreator ? 'Создатель' : 'Участник'}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isCreator && (
                <button
                  onClick={handleDeleteGroup}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold rounded-xl border border-rose-200 transition-all"
                >
                  Удалить группу
                </button>
              )}
              <button
                onClick={handleLeaveGroup}
                className="px-3 py-1.5 bg-white hover:bg-zinc-100 text-zinc-700 text-[11px] font-bold rounded-xl border border-zinc-200 transition-all"
              >
                Покинуть
              </button>
            </div>
          </div>

          {group.description && (
            <p className="text-xs text-zinc-600 bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              {group.description}
            </p>
          )}
        </div>

        <div className="bg-white border border-zinc-200/80 rounded-2xl shadow-sm overflow-hidden">
          <button
            onClick={() => setIsMembersOpen(!isMembersOpen)}
            className="w-full px-5 py-3.5 flex items-center justify-between bg-white hover:bg-zinc-50/50 transition-all text-left"
          >
            <span className="text-xs font-bold text-zinc-900">Участники ({members.length})</span>
            <span className="text-xs text-zinc-400 font-bold transition-transform duration-200" style={{ transform: isMembersOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
              ▼
            </span>
          </button>

          {isMembersOpen && (
            <div className="px-5 pb-4 space-y-1.5 max-h-40 overflow-y-auto border-t border-zinc-100 pt-3">
              {members.map((member, index) => (
                <div 
                  key={index} 
                  onClick={() => handleMemberClick(member)}
                  className="flex items-center justify-between bg-zinc-50/70 hover:bg-zinc-100 border border-zinc-100 px-3 py-2 rounded-xl text-xs cursor-pointer transition-all"
                >
                  <span className="font-bold text-zinc-800">{member}</span>
                  <span className="text-[10px] text-indigo-600 font-bold">Профиль →</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-zinc-200/80 rounded-2xl shadow-sm flex flex-col h-96">
          
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-1">
                <span className="text-xl">💬</span>
                <p className="text-xs font-bold text-zinc-800">Обсуждение клуба</p>
                <p className="text-[11px] text-zinc-400">Отправьте первое сообщение ниже</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.user_id === currentUserId || msg.username === currentUser;
                const canDelete = isMe || isCreator;
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group relative`}>
                    
                    <div className="flex items-center gap-2 mb-0.5 px-1">
                      <span className="text-[10px] text-zinc-500 font-bold">{msg.username}</span>
                      <span className="text-[10px] text-zinc-400 font-medium">{formatMessageTime(msg.created_at)}</span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="text-[10px] text-zinc-400 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100 font-bold"
                          title="Удалить сообщение"
                        >
                          удалить
                        </button>
                      )}
                    </div>

                    <div className={`max-w-[75%] p-3 rounded-2xl text-xs space-y-2 ${isMe ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-zinc-100 text-zinc-900 rounded-bl-none'}`}>
                      
                      {msg.content && <p className="leading-relaxed break-words">{msg.content}</p>}

                      {msg.file_url && (
                        <div className="mt-2">
                          {msg.file_type === 'image' && (
                            <img src={msg.file_url} alt="attachment" className="max-h-48 rounded-xl object-cover cursor-pointer hover:opacity-90" onClick={() => setFullscreenMedia({ url: msg.file_url!, type: 'image' })} />
                          )}
                          {msg.file_type === 'video' && (
                            <video src={msg.file_url} controls className="max-h-48 rounded-xl cursor-pointer" onClick={() => setFullscreenMedia({ url: msg.file_url!, type: 'video' })} />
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

          {isRecording ? (
            <div className="p-3 bg-red-50 border-t border-red-100 flex items-center justify-between rounded-b-2xl">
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
            <form onSubmit={handleSendMessage} className="p-3 bg-zinc-50/80 border-t border-zinc-100 flex items-center gap-2 rounded-b-2xl">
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
                className="p-2 text-zinc-500 hover:text-indigo-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-zinc-200 text-sm"
                title="Прикрепить файл"
              >
                📎
              </button>

              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Сообщение..."
                className="flex-1 px-3.5 py-2 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-600 transition-all shadow-sm"
              />

              <button
                type="button"
                onClick={startRecording}
                className="p-2 text-zinc-500 hover:text-red-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-zinc-200"
                title="Записать голосовое сообщение"
              >
                🎤
              </button>

              <button
                type="submit"
                disabled={isUploading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex-shrink-0 disabled:opacity-50"
              >
                {isUploading ? '...' : 'Отправить'}
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}