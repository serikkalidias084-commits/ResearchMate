'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      // Вход через Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setErrorMsg('Ошибка входа: ' + authError.message);
        setLoading(false);
        return;
      }

      // Успех — переходим на страницу пользователей
      router.push('/users');
      router.refresh();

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
        <h1 className="text-xl font-bold text-gray-900 mb-6 text-center">Вход в аккаунт</h1>
        
        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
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

          <div>
            <label htmlFor="orgName" className="block text-xs font-semibold text-gray-700 mb-1">Organization Name</label>
            <input 
              id="orgName"
              name="orgName"
              type="text" 
              value={orgName} 
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Research Lab"
            />
          </div>

          <div>
            <label htmlFor="orgType" className="block text-xs font-semibold text-gray-700 mb-1">Organization Type</label>
            <input 
              id="orgType"
              name="orgType"
              type="text" 
              value={orgType} 
              onChange={(e) => setOrgType(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="University / Private"
            />
          </div>

          <div>
            <label htmlFor="country" className="block text-xs font-semibold text-gray-700 mb-1">Country</label>
            <input 
              id="country"
              name="country"
              type="text" 
              value={country} 
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="region" className="block text-xs font-semibold text-gray-700 mb-1">Region</label>
            <input 
              id="region"
              name="region"
              type="text" 
              value={region} 
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="city" className="block text-xs font-semibold text-gray-700 mb-1">City</label>
            <input 
              id="city"
              name="city"
              type="text" 
              value={city} 
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="state" className="block text-xs font-semibold text-gray-700 mb-1">State</label>
            <input 
              id="state"
              name="state"
              type="text" 
              value={state} 
              onChange={(e) => setState(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
            {loading ? 'Загрузка...' : 'SIGN IN'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-6">
          Нет аккаунта? <Link href="/register" className="text-indigo-600 font-semibold hover:underline">Зарегистрироваться</Link>
        </p>
      </div>
    </div>
  );
}