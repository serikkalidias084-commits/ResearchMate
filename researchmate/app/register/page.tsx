'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const supabase = createClient();
  const router = useRouter();
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      setErrorMsg('Пожалуйста, согласитесь с условиями использования');
      return;
    }
    setLoading(true);
    setErrorMsg('');

    try {
      // Регистрация в Supabase Auth с сохранением имени и фамилии в метаданные
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (authError) {
        setErrorMsg('Ошибка регистрации: ' + authError.message);
        setLoading(false);
        return;
      }

      // Успех — переходим на страницу входа
      alert('Регистрация успешна!');
      router.push('/login');

    } catch (err: any) {
      console.error(err);
      setErrorMsg('Произошла непредвиденная ошибка: ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-12">
      <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900 mb-6 text-center">Создать аккаунт</h1>
        
        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="firstName" className="block text-xs font-semibold text-gray-700 mb-1">First Name</label>
            <input 
              id="firstName"
              name="firstName"
              type="text" 
              required
              value={firstName} 
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="John"
            />
          </div>

          <div>
            <label htmlFor="lastName" className="block text-xs font-semibold text-gray-700 mb-1">Last Name</label>
            <input 
              id="lastName"
              name="lastName"
              type="text" 
              required
              value={lastName} 
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Doe"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
            <input 
              id="email"
              name="email"
              type="email" 
              required
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="name@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
            <input 
              id="password"
              name="password"
              type="password" 
              required
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="••••••••"
            />
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <input 
              id="terms"
              name="terms"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="terms" className="text-xs text-gray-700">
              I agree to these terms and conditions
            </label>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm mt-4 disabled:opacity-50"
          >
            {loading ? 'Загрузка...' : 'SIGN UP'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-6">
          Уже есть аккаунт? <Link href="/login" className="text-indigo-600 font-semibold hover:underline">Войти</Link>
        </p>
      </div>
    </div>
  );
}