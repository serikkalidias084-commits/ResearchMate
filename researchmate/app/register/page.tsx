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
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isPolicyOpen, setIsPolicyOpen] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { first_name: firstName, last_name: lastName },
        },
      });

      if (authError) {
        setErrorMsg('Ошибка регистрации: ' + authError.message);
        return;
      }

      alert('Регистрация успешна!');
      router.push('/login');
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Произошла непредвиденная ошибка');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900 mb-6 text-center">Создать аккаунт</h1>
        
        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Имя</label>
            <input type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Фамилия</label>
            <input type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Пароль</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div className="text-[11px] text-gray-500 text-center leading-relaxed mt-2">
            Регистрируясь, вы принимаете{' '}
            <button type="button" onClick={() => setIsPolicyOpen(true)} className="text-indigo-600 font-semibold hover:underline">
              Условия использования и Политику конфиденциальности
            </button>
          </div>

          <button type="submit" disabled={loading} className="w-full py-3 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm mt-2">
            {loading ? 'Загрузка...' : 'Зарегистрироваться'}
          </button>
        </form>
      </div>

      {/* Расширенное модальное окно */}
      {isPolicyOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white max-w-2xl w-full p-8 rounded-3xl shadow-xl border border-gray-200 max-h-[85vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Политика использования ResearchMate</h2>
            
            <div className="space-y-6 text-sm text-gray-600 leading-relaxed">
              <section>
                <h3 className="font-bold text-gray-900 mb-2">1. Интеллектуальная собственность и Антиплагиат</h3>
                <p>Все материалы, опубликованные на платформе, являются собственностью их авторов. Мы придерживаемся строгой академической политики: любое несанкционированное копирование, выдача чужих исследований за свои (плагиат) или использование чужого кода без указания авторства запрещены. При обнаружении нарушений аккаунт нарушителя будет заблокирован навсегда.</p>
              </section>

              <section>
                <h3 className="font-bold text-gray-900 mb-2">2. Конфиденциальность данных</h3>
                <p>Мы уважаем вашу приватность. Собираемые данные (имя, email) используются исключительно для идентификации вас в системе и координации внутри рабочих групп. Мы гарантируем, что ваши персональные данные не будут проданы или переданы третьим лицам.</p>
              </section>

              <section>
                <h3 className="font-bold text-gray-900 mb-2">3. Правила поведения (Code of Conduct)</h3>
                <p>ResearchMate — пространство для профессионального роста. Запрещено: распространение вредоносного ПО, спам, проявление дискриминации, агрессия или любые попытки взлома инфраструктуры платформы. Будьте уважительны к коллегам.</p>
              </section>

              <section>
                <h3 className="font-bold text-gray-900 mb-2">4. Отказ от ответственности</h3>
                <p>Платформа предоставляется "как есть". Администрация не несет ответственности за качество научных результатов или успех проектов, созданных пользователями. Помните, что ответственность за содержание ваших проектов лежит на вас.</p>
              </section>

              <section>
                <h3 className="font-bold text-gray-900 mb-2">5. Обновления политики</h3>
                <p>Мы можем обновлять условия использования по мере развития платформы. Продолжая пользоваться ResearchMate, вы автоматически принимаете обновленные правила.</p>
              </section>
            </div>

            <button onClick={() => setIsPolicyOpen(false)} className="mt-8 w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
              Принять и закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
}