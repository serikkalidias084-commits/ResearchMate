'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function AddProjectPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('Dis');
  const [scienceArea, setScienceArea] = useState('Aerospace engineering');
  const [description, setDescription] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);

    const { error } = await supabase.from('projects').insert([
      {
        title,
        description,
        science_area: scienceArea,
        author,
        media_url: mediaUrl || null,
        media_type: mediaUrl ? (mediaUrl.match(/\.(mp4|webm|ogg)$/i) ? 'video' : 'image') : null,
      },
    ]);

    setLoading(false);

    if (error) {
      alert('Ошибка при создании проекта: ' + error.message);
      return;
    }

    router.push('/projects');
  };

  return (
    <div className="max-w-xl mx-auto px-6 py-10">
      <Link href="/projects" className="text-indigo-600 text-xs font-bold hover:underline mb-6 inline-flex items-center gap-1">
        &larr; Назад к проектам
      </Link>

      <div className="bg-white p-8 rounded-3xl border border-zinc-200/80 shadow-sm space-y-6">
        <h1 className="text-xl font-black text-zinc-900">Создать новый проект</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1.5">Название проекта</label>
            <input 
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)}
              placeholder="например, Solid-fuel rocket telemetry"
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:border-indigo-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1.5">Имя автора</label>
            <input 
              type="text" 
              value={author} 
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:border-indigo-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1.5">Тема / Научная область</label>
            <input 
              type="text" 
              value={scienceArea} 
              onChange={(e) => setScienceArea(e.target.value)}
              placeholder="например, Aerospace engineering"
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:border-indigo-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1.5">Ссылка на фото / видео (URL)</label>
            <input 
              type="text" 
              value={mediaUrl} 
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://example.com/image.png"
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1.5">Описание проекта</label>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Опишите суть проекта..."
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:outline-none focus:border-indigo-600 resize-none"
              required
            />
          </div>

          <div className="pt-2">
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3.5 bg-indigo-600 text-white text-xs font-bold rounded-2xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-600/20 disabled:opacity-50"
            >
              {loading ? 'Публикация...' : 'Опубликовать проект'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}