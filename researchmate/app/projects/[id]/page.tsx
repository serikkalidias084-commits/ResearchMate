'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

interface Comment {
  id: string;
  author: string;
  text: string;
  date: string;
  likes: number;
  likedBy?: string[];
  dislikes: number;
  dislikedBy?: string[];
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'audio';
}

interface Project {
  id: string;
  title: string;
  description: string;
  science_area: string;
  author: string;
  user_id?: string;
  media_url?: string;
  media_type?: 'image' | 'video' | 'audio';
  comments?: Comment[];
}

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const supabase = createClient();

  const [project, setProject] = useState<Project | null>(null);
  const [currentUser, setCurrentUser] = useState('Загрузка...');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('Загрузка...');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editScienceArea, setEditScienceArea] = useState('');
  const [editMediaUrl, setEditMediaUrl] = useState<string | undefined>(undefined);
  const [editMediaType, setEditMediaType] = useState<'image' | 'video' | undefined>(undefined);
  
  const [isProjectExpanded, setIsProjectExpanded] = useState(true);

  const [newComment, setNewComment] = useState('');
  const [commentSort, setCommentSort] = useState<'newest' | 'score'>('newest');
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const commentFileInputRef = useRef<HTMLInputElement>(null);
  const projectFileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    async function initData() {
      if (!projectId) return;

      const { data: { user } } = await supabase.auth.getUser();
      let resolvedUser = 'Исследователь';
      let resolvedUserId = null;
      if (user) {
        resolvedUserId = user.id;
        setCurrentUserId(user.id);
        resolvedUser = user.user_metadata?.username || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Исследователь';
        setCurrentUser(resolvedUser);
      } else {
        setCurrentUser('Гость');
      }

      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      if (error) {
        console.error('Error fetching project:', error);
      } else if (data) {
        setProject(data);
        setEditTitle(data.title || '');
        setEditDescription(data.description || '');
        setEditScienceArea(data.science_area || '');
        setEditMediaUrl(data.media_url);
        setEditMediaType(data.media_type as 'image' | 'video' | undefined);

        let name = data.author;
        if (!name && data.user_id) {
          if (data.user_id === resolvedUserId) {
            name = resolvedUser;
          } else {
            const { data: profile } = await supabase
              .from('profiles')
              .select('username, full_name')
              .eq('id', data.user_id)
              .single();
            if (profile) {
              name = profile.username || profile.full_name;
            }
          }
        }
        setAuthorName(name || 'Исследователь');
      }
      setLoading(false);
    }

    initData();

    const channel = supabase
      .channel(`project-realtime-${projectId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'projects',
          filter: `id=eq.${projectId}`,
        },
        (payload) => {
          if (payload.new) {
            const updated = payload.new as Project;
            setProject(updated);
            setEditTitle(updated.title || '');
            setEditDescription(updated.description || '');
            setEditScienceArea(updated.science_area || '');
            setEditMediaUrl(updated.media_url);
            setEditMediaType(updated.media_type as 'image' | 'video' | undefined);
            if (updated.author) {
              setAuthorName(updated.author);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId, supabase]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-xs text-zinc-400 font-medium">
        Загрузка проекта...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-white text-zinc-600 flex items-center justify-center text-xs flex-col gap-4 font-medium">
        <p>Проект не найден.</p>
        <Link href="/projects" className="text-indigo-600 hover:underline font-bold">← Назад к проектам</Link>
      </div>
    );
  }

  const isAuthor = Boolean(
    currentUserId && 
    project.user_id && 
    currentUserId === project.user_id
  );

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast('Ссылка на проект скопирована в буфер обмена!');
  };

  const handleProjectFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const isVideo = file.type.startsWith('video');
      setEditMediaUrl(result);
      setEditMediaType(isVideo ? 'video' : 'image');
      showToast('Медиафайл проекта успешно прикреплен!');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveChanges = async () => {
    if (!isAuthor) return;

    const { error } = await supabase
      .from('projects')
      .update({
        title: editTitle,
        description: editDescription,
        science_area: editScienceArea,
        media_url: editMediaUrl,
        media_type: editMediaType,
      })
      .eq('id', projectId);

    if (error) {
      showToast('Ошибка сохранения: ' + error.message);
      return;
    }

    setProject({
      ...project,
      title: editTitle,
      description: editDescription,
      science_area: editScienceArea,
      media_url: editMediaUrl,
      media_type: editMediaType,
    });

    showToast('Изменения успешно сохранены в Supabase!');
  };

  const handleAddComment = async (text: string, mediaUrl?: string, mediaType?: 'image' | 'video' | 'audio') => {
    const newCommentObj: Comment = {
      id: Date.now().toString(),
      author: currentUser,
      text,
      date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
      likes: 0,
      likedBy: [],
      dislikes: 0,
      dislikedBy: [],
      mediaUrl,
      mediaType
    };

    const currentComments = project.comments || [];
    const updatedComments = [...currentComments, newCommentObj];

    const { error } = await supabase
      .from('projects')
      .update({ comments: updatedComments })
      .eq('id', projectId);

    if (error) {
      console.error('Error saving comment:', error);
      showToast('Не удалось отправить комментарий');
      return;
    }

    setProject({ ...project, comments: updatedComments });
    showToast('Комментарий успешно добавлен!');
  };

  const handleDeleteComment = async (commentId: string) => {
    const currentComments = project.comments || [];
    const updatedComments = currentComments.filter(c => c.id !== commentId);

    const { error } = await supabase
      .from('projects')
      .update({ comments: updatedComments })
      .eq('id', projectId);

    if (error) {
      console.error('Error deleting comment:', error);
      showToast('Не удалось удалить комментарий');
      return;
    }

    setProject({ ...project, comments: updatedComments });
    showToast('Комментарий удален');
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    handleAddComment(newComment);
    setNewComment('');
  };

  const handleCommentKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!newComment.trim()) return;
      handleAddComment(newComment);
      setNewComment('');
    }
  };

  const handleCommentFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const isVideo = file.type.startsWith('video');
      handleAddComment(
        isVideo ? '📹 Видеоматериал' : '📷 Фотоматериал', 
        result, 
        isVideo ? 'video' : 'image'
      );
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          handleAddComment('🎤 Аудиосообщение', reader.result as string, 'audio');
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      showToast('Идет запись аудио...');
    } catch (err) {
      showToast('Нет доступа к микрофону.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    const currentComments = project.comments || [];
    const updatedComments = currentComments.map(c => {
      if (c.id === commentId) {
        const likedBy = Array.isArray(c.likedBy) ? c.likedBy : [];
        const dislikedBy = Array.isArray(c.dislikedBy) ? c.dislikedBy : [];
        const hasLiked = likedBy.includes(currentUser);
        const hasDisliked = dislikedBy.includes(currentUser);

        let newLikedBy, newLikes, newDislikedBy = dislikedBy, newDislikes = c.dislikes || 0;

        if (hasLiked) {
          newLikedBy = likedBy.filter(u => u !== currentUser);
          newLikes = Math.max(0, (c.likes || 1) - 1);
        } else {
          newLikedBy = [...likedBy, currentUser];
          newLikes = (c.likes || 0) + 1;
          if (hasDisliked) {
            newDislikedBy = dislikedBy.filter(u => u !== currentUser);
            newDislikes = Math.max(0, (c.dislikes || 1) - 1);
          }
        }
        return { ...c, likes: newLikes, likedBy: newLikedBy, dislikes: newDislikes, dislikedBy: newDislikedBy };
      }
      return c;
    });

    await supabase.from('projects').update({ comments: updatedComments }).eq('id', projectId);
    setProject({ ...project, comments: updatedComments });
  };

  const handleDislikeComment = async (commentId: string) => {
    const currentComments = project.comments || [];
    const updatedComments = currentComments.map(c => {
      if (c.id === commentId) {
        const dislikedBy = Array.isArray(c.dislikedBy) ? c.dislikedBy : [];
        const likedBy = Array.isArray(c.likedBy) ? c.likedBy : [];
        const hasDisliked = dislikedBy.includes(currentUser);
        const hasLiked = likedBy.includes(currentUser);

        let newDislikedBy, newDislikes, newLikedBy = likedBy, newLikes = c.likes || 0;

        if (hasDisliked) {
          newDislikedBy = dislikedBy.filter(u => u !== currentUser);
          newDislikes = Math.max(0, (c.dislikes || 1) - 1);
        } else {
          newDislikedBy = [...dislikedBy, currentUser];
          newDislikes = (c.dislikes || 0) + 1;
          if (hasLiked) {
            newLikedBy = likedBy.filter(u => u !== currentUser);
            newLikes = Math.max(0, (c.likes || 1) - 1);
          }
        }
        return { ...c, likes: newLikes, likedBy: newLikedBy, dislikes: newDislikes, dislikedBy: newDislikedBy };
      }
      return c;
    });

    await supabase.from('projects').update({ comments: updatedComments }).eq('id', projectId);
    setProject({ ...project, comments: updatedComments });
  };

  const comments = project.comments || [];
  const sortedComments = [...comments].sort((a, b) => {
    if (commentSort === 'score') {
      const scoreA = (a.likes || 0) - (a.dislikes || 0);
      const scoreB = (b.likes || 0) - (b.dislikes || 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
    }
    return Number(b.id) - Number(a.id);
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50/60 to-white text-zinc-900 p-6 flex flex-col items-center relative">
      
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-zinc-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold animate-fade-in border border-zinc-800 flex items-center gap-2.5">
          <span className="text-indigo-400">✦</span>
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-3xl w-full space-y-6">
        
        <div className="flex items-center justify-between">
          <button 
            onClick={() => router.push('/projects')} 
            className="px-4 py-2 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-bold rounded-2xl border border-zinc-200/80 transition-all shadow-sm flex items-center gap-1.5"
          >
            <span>←</span> Назад к проектам
          </button>

          <button 
            onClick={handleShare}
            className="px-4 py-2 bg-white hover:bg-zinc-100 text-indigo-600 text-xs font-bold rounded-2xl border border-zinc-200/80 transition-all shadow-sm flex items-center gap-1.5"
          >
            <span>🔗</span> Поделиться проектом
          </button>
        </div>

        <div className="bg-white border border-zinc-200/70 p-8 rounded-3xl space-y-6 shadow-sm">
          
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-3.5 py-1.5 rounded-xl shadow-sm">
              {project.science_area || 'Научный проект'}
            </span>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <span>Автор:</span>
                {project.user_id ? (
                  <Link 
                    href={`/researchers/${project.user_id}`}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-xl text-indigo-700 font-bold transition-all shadow-sm"
                  >
                    {authorName}
                  </Link>
                ) : (
                  <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-700 font-bold">
                    {authorName}
                  </span>
                )}
              </div>

              <button
                onClick={() => setIsProjectExpanded(!isProjectExpanded)}
                className="px-3 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold rounded-xl transition-all flex items-center gap-1 border border-zinc-200"
              >
                <span>{isProjectExpanded ? '▲ Свернуть' : '▼ Развернуть'}</span>
              </button>
            </div>
          </div>

          {isProjectExpanded && (
            <div className="space-y-6 animate-fade-in">
              {isAuthor ? (
                <div className="space-y-4 pt-2 border-t border-zinc-100">
                  <input 
                    type="file" 
                    ref={projectFileInputRef} 
                    onChange={handleProjectFileUpload} 
                    accept="image/*,video/*" 
                    className="hidden" 
                  />

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <label className="text-xs font-bold text-zinc-700">Название проекта</label>
                      <span className="text-[10px] text-zinc-400 font-mono">{editTitle.length} символов</span>
                    </div>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all shadow-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-700">Область науки</label>
                    <input
                      type="text"
                      value={editScienceArea}
                      onChange={(e) => setEditScienceArea(e.target.value)}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all shadow-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <label className="text-xs font-bold text-zinc-700">Описание проекта</label>
                      <span className="text-[10px] text-zinc-400 font-mono">{editDescription.length} символов</span>
                    </div>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      rows={4}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all shadow-sm resize-none"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => projectFileInputRef.current?.click()}
                      className="px-4 py-2.5 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-bold rounded-2xl transition-all shadow-sm flex items-center gap-2"
                    >
                      <span>📎</span>
                      <span>{editMediaUrl ? 'Изменить фото/видео проекта' : 'Прикрепить фото/видео к проекту'}</span>
                    </button>
                    {editMediaUrl && (
                      <span className="text-xs text-emerald-600 font-bold">✓ Файл прикреплен</span>
                    )}
                  </div>

                  <button
                    onClick={handleSaveChanges}
                    className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20"
                  >
                    Сохранить изменения
                  </button>
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-zinc-100">
                  <h1 className="text-xl md:text-2xl font-black text-zinc-900">{project.title}</h1>
                  <p className="text-xs md:text-sm text-zinc-600 leading-relaxed bg-zinc-50/60 p-5 rounded-2xl border border-zinc-100 whitespace-pre-wrap">{project.description}</p>
                </div>
              )}

              {editMediaUrl && (
                <div className="pt-2">
                  {editMediaType === 'video' ? (
                    <video src={editMediaUrl} controls className="rounded-2xl w-full max-h-80 object-cover shadow-sm" />
                  ) : (
                    <img src={editMediaUrl} alt="project media" className="rounded-2xl w-full max-h-80 object-cover shadow-sm" />
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white border border-zinc-200/70 p-8 rounded-3xl space-y-6 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-4 border-b border-zinc-100 pb-5">
            <h2 className="text-sm font-black text-zinc-900 uppercase tracking-wider flex items-center gap-2">
              <span>Обсуждение проекта ({comments.length})</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            </h2>
            
            <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-2xl border border-zinc-200/60">
              <button
                onClick={() => setCommentSort('newest')}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                  commentSort === 'newest' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                Новые
              </button>
              <button
                onClick={() => setCommentSort('score')}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                  commentSort === 'score' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                По рейтингу
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmitComment} className="space-y-4">
            <input 
              type="file" 
              ref={commentFileInputRef} 
              onChange={handleCommentFileUpload} 
              accept="image/*,video/*" 
              className="hidden" 
            />

            <div className="space-y-1.5">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={handleCommentKeyDown}
                placeholder="Поделитесь мнением или задайте вопрос... (Ctrl + Enter для отправки)"
                rows={3}
                className="w-full px-4 py-3.5 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 resize-none transition-all shadow-sm"
              />
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => commentFileInputRef.current?.click()}
                  className="p-2.5 text-zinc-500 hover:text-indigo-600 transition-colors rounded-2xl bg-zinc-50 border border-zinc-200 shadow-sm"
                  title="Прикрепить файл (фото/видео)"
                >
                  📎
                </button>

                {isRecording ? (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="px-4 py-2.5 bg-rose-600 text-white text-xs font-bold rounded-2xl hover:bg-rose-700 transition-colors animate-pulse shadow-sm"
                  >
                    ⏹ Стоп запись
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="px-4 py-2.5 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border border-zinc-200 text-xs font-bold rounded-2xl transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <span>🎤</span>
                    <span>Голосовое</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition-all shadow-md shadow-indigo-600/20"
              >
                Опубликовать мнение
              </button>
            </div>
          </form>

          <div className="space-y-4 pt-2 border-t border-zinc-100">
            {sortedComments.length === 0 ? (
              <div className="text-center py-10 text-zinc-400 text-xs font-medium">
                Пока нет отзывов. Будьте первыми!
              </div>
            ) : (
              sortedComments.map((comment) => {
                const hasUserLiked = Array.isArray(comment.likedBy) && comment.likedBy.includes(currentUser);
                const hasUserDisliked = Array.isArray(comment.dislikedBy) && comment.dislikedBy.includes(currentUser);
                
                const canDelete = (currentUser || '').toLowerCase() === (comment.author || '').toLowerCase() || isAuthor;

                return (
                  <div key={comment.id} className="bg-zinc-50/60 border border-zinc-200/70 p-5 rounded-2xl space-y-2.5 shadow-sm hover:border-zinc-300 transition-all">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-600">{comment.author}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-zinc-400 font-medium">{comment.date}</span>
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-[10px] font-bold text-rose-500 hover:text-rose-700 transition-colors bg-white px-2 py-0.5 rounded-lg border border-rose-100 shadow-sm"
                          >
                            Удалить
                          </button>
                        )}
                      </div>
                    </div>

                    {comment.mediaType === 'image' && comment.mediaUrl && (
                      <img src={comment.mediaUrl} alt="media" className="rounded-xl max-h-48 w-full object-cover my-1 shadow-sm" />
                    )}
                    {comment.mediaType === 'video' && comment.mediaUrl && (
                      <video src={comment.mediaUrl} controls className="rounded-xl max-h-48 w-full my-1 shadow-sm" />
                    )}
                    {comment.mediaType === 'audio' && comment.mediaUrl && (
                      <audio src={comment.mediaUrl} controls className="w-full h-8 my-1" />
                    )}

                    <p className="text-xs text-zinc-700 whitespace-pre-wrap leading-relaxed">{comment.text}</p>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        onClick={() => handleLikeComment(comment.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 border text-xs font-bold rounded-xl transition-all shadow-sm ${
                          hasUserLiked 
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
                            : 'bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-600'
                        }`}
                      >
                        <span>▲</span>
                        <span>{comment.likes || 0}</span>
                      </button>

                      <button
                        onClick={() => handleDislikeComment(comment.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 border text-xs font-bold rounded-xl transition-all shadow-sm ${
                          hasUserDisliked 
                            ? 'bg-rose-50 border-rose-200 text-rose-600' 
                            : 'bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-600'
                        }`}
                      >
                        <span>▼</span>
                        <span>{comment.dislikes || 0}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
}