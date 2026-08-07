'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function AddProjectPage() {
  const router = useRouter();
  const supabase = createClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scienceArea, setScienceArea] = useState('');
  const [author, setAuthor] = useState('Dis');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video' | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const isVideo = file.type.startsWith('video');
      setMediaUrl(result);
      setMediaType(isVideo ? 'video' : 'image');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert('Заполните название и описание проекта!');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('projects').insert([
      {
        title,
        description,
        science_area: scienceArea || 'Общая наука',
        author: author || 'Dis',
        media_url: mediaUrl || null,
        media_type: mediaType || null,
        comments: []
      }
    ]);

    setLoading(false);

    if (error) {
      alert('Ошибка при создании проекта: ' + error.message);
      return;
    }

    router.push('/projects');
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100 p-6 flex flex-col items-center">
      <div className="max-w-2xl w-full space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/projects" className="text-zinc-500 hover:text-white font-mono text-xs">
            ← НАЗАД К ПРОЕКТАМ
          </Link>
          <h1 className="text-xs font-mono font-bold text-indigo-400">НОВЫЙ ПРОЕКТ</h1>
        </div>

        <form onSubmit={handleSubmit} className="bg-zinc-950 border border-zinc-800 p-6 rounded-2xl space-y-4 shadow-2xl">
          <div className="space-y-1">
            <label className="text-[10px] font-mono text-zinc-400">Название проекта</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Введите название..."
              required
              className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-zinc-400">Область науки</label>
            <input
              type="text"
              value={scienceArea}
              onChange={(e) => setScienceArea(e.target.value)}
              placeholder="Например: Ракетостроение, Физика..."
              className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-zinc-400">Автор</label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-zinc-400">Описание проекта</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Опишите суть проекта..."
              rows={5}
              required
              className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-mono text-zinc-400">Медиаматериал (фото/видео)</label>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept="image/*,video/*" 
              className="hidden" 
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 text-xs font-mono rounded-xl transition-all"
              >
                📎 Выбрать файл
              </button>
              {mediaUrl && (
                <span className="text-[10px] font-mono text-indigo-400">Файл прикреплен ✓</span>
              )}
            </div>

            {mediaUrl && mediaType === 'image' && (
              <img src={mediaUrl} alt="preview" className="rounded-xl max-h-40 w-full object-cover mt-2" />
            )}
            {mediaUrl && mediaType === 'video' && (
              <video src={mediaUrl} controls className="rounded-xl max-h-40 w-full mt-2" />
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 text-white text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(99,102,241,0.3)]"
            >
              {loading ? 'Публикация...' : 'Опубликовать проект'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}