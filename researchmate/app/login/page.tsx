'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();
  
  const supabase = createClient();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    if (isSignUp) {
      // Регистрация
      const { data, error } = await supabase.auth.signUp({ email, password });
      
      if (error) {
        setErrorMsg('Ошибка регистрации: ' + error.message);
      } else {
        // Создаем профиль в таблице profiles для страницы исследователей
        if (data.user) {
          const username = email.split('@')[0];
          await supabase.from('profiles').upsert({
            id: data.user.id,
            username: username
          });
        }

        alert('Регистрация успешна! Теперь вы можете войти.');
        setIsSignUp(false);
      }
    } else {
      // Вход
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        setErrorMsg('Ошибка входа: Неверный email или пароль');
      } else {
        // Страховка: обновляем профиль и при входе, чтобы он точно был в базе
        if (data.user) {
          const username = email.split('@')[0];
          await supabase.from('profiles').upsert({
            id: data.user.id,
            username: username
          });
        }
        
        router.push('/researchers');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-zinc-50/50 text-zinc-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white border border-zinc-200/80 p-8 rounded-2xl shadow-sm space-y-6">
        
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl mx-auto flex items-center justify-center font-bold text-sm shadow-sm border border-indigo-100/50">
            RM
          </div>
          <h1 className="text-base font-bold text-zinc-900">
            {isSignUp ? 'Регистрация в ResearchMate' : 'Вход в ResearchMate'}
          </h1>
          <p className="text-xs text-zinc-500 font-medium">
            {isSignUp ? 'Создайте учетную запись исследователя' : 'Войдите в систему'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-zinc-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-600 transition-all shadow-sm"
              placeholder="name@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-zinc-700">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-600 transition-all shadow-sm"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
          >
            {loading ? 'Загрузка...' : isSignUp ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </form>

        <div className="text-center pt-2">
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg('');
            }}
            className="text-xs text-indigo-600 font-bold hover:underline transition-all"
          >
            {isSignUp ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
          </button>
        </div>

      </div>
    </div>
  );
}