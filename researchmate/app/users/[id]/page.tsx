'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface Message {
  id: string;
  sender: string;
  recipient: string;
  text: string;
  videoUrl?: string;
  date: string;
}

export default function TelegramChatPage() {
  const params = useParams();
  const profileUser = decodeURIComponent(params?.id as string);
  
  const [currentUsername, setCurrentUsername] = useState('Dis');
  const [currentUserAvatar, setCurrentUserAvatar] = useState('');
  const [profileAvatar, setProfileAvatar] = useState('');
  
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('username') || 'Dis';
      setCurrentUsername(user);

      // Загружаем аватарки из localStorage
      const avatars = JSON.parse(localStorage.getItem('user_avatars') || '{}');
      if (avatars[user]) setCurrentUserAvatar(avatars[user]);
      if (avatars[profileUser]) setProfileAvatar(avatars[profileUser]);
    }
    loadMessages();
  }, [profileUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadMessages = () => {
    const saved = localStorage.getItem('user_messages');
    if (saved) {
      try {
        const parsed: Message[] = JSON.parse(saved);
        const conversation = parsed.filter(
          m => (m.sender === currentUsername && m.recipient === profileUser) ||
               (m.sender === profileUser && m.recipient === currentUsername)
        );
        setMessages(conversation);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const saveAndAddMessage = (text: string, videoUrl?: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      sender: currentUsername,
      recipient: profileUser,
      text: text.trim(),
      videoUrl,
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const saved = localStorage.getItem('user_messages');
    let allMessages: Message[] = [];
    if (saved) {
      try {
        allMessages = JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }

    allMessages.push(newMessage);
    localStorage.setItem('user_messages', JSON.stringify(allMessages));
    loadMessages();
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    saveAndAddMessage(messageText);
    setMessageText('');
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      alert('Пожалуйста, выберите видеофайл');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        saveAndAddMessage('📹 [Видеозапись]', result);
      }
    };
    reader.readAsDataURL(file);
    
    if (e.target) e.target.value = '';
  };

  return (
    <div className="flex flex-col h-screen bg-[#e7ebf0]">
      {/* Шапка чата с аватаркой */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-4">
          <Link href="/projects" className="text-gray-500 hover:text-gray-700 text-sm font-medium flex items-center gap-1">
            &larr; Назад
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow">
              {profileAvatar ? (
                <img src={profileAvatar} alt={profileUser} className="w-full h-full object-cover" />
              ) : (
                profileUser.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900">{profileUser}</h1>
              <p className="text-[11px] text-emerald-600 font-medium">в сети</p>
            </div>
          </div>
        </div>

        {/* Ссылка на переход в настройки своего профиля */}
        <Link href="/profile" className="text-xs text-indigo-600 font-medium hover:underline">
          Изменить мой профиль
        </Link>
      </header>

      {/* Область сообщений */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
        {messages.length > 0 ? (
          messages.map((msg) => {
            const isMe = msg.sender === currentUsername;
            const senderAvatar = isMe ? currentUserAvatar : profileAvatar;

            return (
              <div key={msg.id} className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                {/* Аватар собеседника слева */}
                {!isMe && (
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-300 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white mb-1">
                    {senderAvatar ? (
                      <img src={senderAvatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      msg.sender.charAt(0).toUpperCase()
                    )}
                  </div>
                )}

                <div 
                  className={`max-w-[85%] sm:max-w-[60%] px-4 py-2.5 rounded-2xl shadow-sm text-sm ${
                    isMe 
                      ? 'bg-[#eeffde] text-gray-900 rounded-br-sm' 
                      : 'bg-white text-gray-900 rounded-bl-sm'
                  }`}
                >
                  {msg.videoUrl && (
                    <div className="mb-2 overflow-hidden rounded-xl bg-black">
                      <video 
                        src={msg.videoUrl} 
                        controls 
                        className="w-full max-h-64 object-contain"
                      />
                    </div>
                  )}
                  {msg.text && <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>}
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="text-[10px] text-gray-400 select-none">{msg.date}</span>
                    {isMe && <span className="text-[10px] text-sky-500 font-bold">✓✓</span>}
                  </div>
                </div>

                {/* Аватарка отправителя справа */}
                {isMe && (
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-indigo-500 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white mb-1">
                    {senderAvatar ? (
                      <img src={senderAvatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      currentUsername.charAt(0).toUpperCase()
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="bg-white/60 p-4 rounded-full mb-2 shadow-inner">
              💬
            </div>
            <p className="text-xs text-gray-500">Нет сообщений. Начните общение или отправьте видео!</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Панель ввода сообщения */}
      <div className="bg-white border-t border-gray-200 p-3">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex items-center gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleVideoUpload} 
            accept="video/*" 
            className="hidden" 
          />
          
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 text-gray-500 hover:text-indigo-600 hover:bg-gray-100 rounded-full transition-colors"
            title="Прикрепить видео"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>

          <input 
            type="text" 
            placeholder="Сообщение..." 
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="flex-1 px-4 py-2.5 bg-gray-100 border-none rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />

          <button 
            type="submit"
            className="p-2.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-colors shadow-md flex items-center justify-center"
            title="Отправить"
          >
            <svg className="w-4 h-4 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}