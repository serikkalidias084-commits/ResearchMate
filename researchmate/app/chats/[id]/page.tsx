'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Message {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
}

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const chatId = params.id as string;

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUser, setCurrentUser] = useState('Dis');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedUser = localStorage.getItem('username') || 'Dis';
      setCurrentUser(savedUser);

      // Загружаем сохраненные сообщения этого чата
      const allMessages = JSON.parse(localStorage.getItem(`chat_msgs_${chatId}`) || '[]');
      setMessages(allMessages);

      // Настраиваем мгновенную синхронизацию в реальном времени между вкладками
      const channel = new BroadcastChannel(`chat_channel_${chatId}`);
      channel.onmessage = (event) => {
        setMessages((prev) => [...prev, event.data]);
      };

      return () => {
        channel.close();
      };
    }
  }, [chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const msg: Message = {
      id: Date.now().toString(),
      sender: currentUser,
      text: newMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, msg];
    setMessages(updatedMessages);
    localStorage.setItem(`chat_msgs_${chatId}`, JSON.stringify(updatedMessages));

    // Мгновенно отправляем в другие открытые окна этого чата в реальном времени
    const channel = new BroadcastChannel(`chat_channel_${chatId}`);
    channel.postMessage(msg);
    channel.close();

    setNewMessage('');
  };

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col">
      <div className="max-w-3xl w-full mx-auto px-4 py-6 flex flex-col h-[calc(100vh-4rem)]">
        {/* Шапка чата */}
        <div className="bg-white border border-gray-200 px-6 py-3.5 rounded-2xl mb-4 flex items-center justify-between shadow-sm flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <button 
              onClick={() => router.back()} 
              className="text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
            >
              ← Назад
            </button>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
              💬
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900">Чат сообщества</h1>
              <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> 
                Режим реального времени активен
              </p>
            </div>
          </div>
        </div>

        {/* Список сообщений */}
        <div className="flex-1 bg-white border border-gray-200 rounded-3xl p-6 overflow-y-auto mb-4 flex flex-col space-y-3 shadow-sm">
          {messages.length === 0 ? (
            <div className="m-auto text-center text-xs text-gray-400 bg-gray-50 px-4 py-3 rounded-2xl border border-gray-100">
              Пока нет сообщений. Напишите первое сообщение!
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender === currentUser;
              return (
                <div 
                  key={msg.id} 
                  className={`flex flex-col max-w-[75%] ${isMe ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                >
                  <div 
                    className={`px-4 py-2.5 rounded-2xl text-xs space-y-1 shadow-sm ${
                      isMe 
                        ? 'bg-indigo-600 text-white rounded-br-none' 
                        : 'bg-gray-100 text-gray-900 rounded-bl-none'
                    }`}
                  >
                    {!isMe && <p className="text-[10px] font-bold text-indigo-500">{msg.sender}</p>}
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                    <p className={`text-[9px] text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                      {msg.timestamp}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Поле ввода */}
        <form onSubmit={handleSendMessage} className="bg-white border border-gray-200 p-2.5 rounded-2xl flex items-center gap-2 flex-shrink-0 shadow-sm">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="🔍 Написать сообщение..."
            className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-sm"
          >
            Отправить
          </button>
        </form>
      </div>
    </div>
  );
}