import { useCallback, useState } from 'react';
import { chatAPI } from '../services/api';
import toast from 'react-hot-toast';
import { ChatContext } from './contexts';
import { createRevealer } from '../utils/revealer';

export const ChatProvider = ({ children }) => {
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [loadingChats, setLoadingChats] = useState(true);
  const [chatsError, setChatsError] = useState(false);
  // The chat waiting for an answer, so other chats don't show its progress
  const [sendingChatId, setSendingChatId] = useState(null);

  const loadChats = useCallback(async () => {
    setLoadingChats(true);
    setChatsError(false);
    try {
      const { data } = await chatAPI.getAll();
      setChats(data.chats);
    } catch {
      setChatsError(true);
      toast.error('Failed to load conversations');
    } finally {
      setLoadingChats(false);
    }
  }, []);

  const loadChat = useCallback(async (chatId) => {
    try {
      const { data } = await chatAPI.getById(chatId);
      setActiveChat(data.chat);
      return data.chat;
    } catch {
      toast.error('Failed to load conversation');
      return null;
    }
  }, []);

  const createChat = async (subject = 'General') => {
    try {
      const { data } = await chatAPI.create({ subject });
      setChats(prev => [
        { ...data.chat, messageCount: 0, lastMessage: '' },
        ...prev,
      ]);
      setActiveChat(data.chat);
      return data.chat;
    } catch {
      toast.error('Failed to create conversation');
      return null;
    }
  };

  // Shared by text, image and voice: show the question at once, reveal the answer
  // as it arrives, then swap both for the saved messages.
  // Resolves to true when the answer was saved.
  const ask = async (question, request, failureMessage) => {
    if (!activeChat || sendingChatId) return false;

    const chatId = activeChat._id;
    const stamp = Date.now();
    const userTempId = `temp_user_${stamp}`;
    const answerTempId = `temp_answer_${stamp}`;

    // The student may open another chat while the answer is still being written
    const updateChat = (change) =>
      setActiveChat(prev => (prev?._id === chatId ? { ...prev, ...change(prev) } : prev));

    const withoutTemps = (messages) =>
      messages.filter(m => m._id !== userTempId && m._id !== answerTempId);

    const showAnswer = (content) => updateChat(prev => {
      const isShown = prev.messages.some(m => m._id === answerTempId);
      return {
        messages: isShown
          ? prev.messages.map(m => (m._id === answerTempId ? { ...m, content } : m))
          : [...prev.messages, { _id: answerTempId, role: 'assistant', content, isStreaming: true }],
      };
    });

    const revealer = createRevealer(showAnswer);
    setSendingChatId(chatId);
    updateChat(prev => ({
      messages: [...prev.messages, { _id: userTempId, role: 'user', timestamp: new Date(), ...question }],
    }));

    try {
      const saved = await request(chatId, (event) => {
        if (event.type === 'token') revealer.push(event.text);
        if (event.type === 'transcript') {
          updateChat(prev => ({
            messages: prev.messages.map(m => (m._id === userTempId ? { ...m, content: event.text } : m)),
          }));
        }
      });
      await revealer.finish();

      const { userMessage, assistantMessage, title, subject } = saved;
      updateChat(prev => ({
        title,
        subject,
        messages: [
          ...withoutTemps(prev.messages).filter(m => m._id !== userMessage._id && m._id !== assistantMessage._id),
          userMessage,
          assistantMessage,
        ],
      }));

      // Move the chat to the top of the list with its new title and preview
      setChats(prev => {
        const chat = prev.find(c => c._id === chatId);
        if (!chat) return prev;
        return [
          {
            ...chat,
            title,
            subject,
            messageCount: (chat.messageCount || 0) + 2,
            lastMessage: assistantMessage.content.substring(0, 100),
            lastActivity: new Date(),
          },
          ...prev.filter(c => c._id !== chatId),
        ];
      });
      return true;
    } catch (err) {
      revealer.stop();
      updateChat(prev => ({ messages: withoutTemps(prev.messages) }));
      toast.error(err.name === 'TimeoutError' ? 'The answer took too long. Please try again.' : err.message || failureMessage);
      return false;
    } finally {
      setSendingChatId(null);
    }
  };

  const sendTextMessage = (question, subjects = []) => ask(
    { content: question, inputType: 'text' },
    (chatId, onEvent) => chatAPI.askText(chatId, question, subjects, onEvent),
    'Failed to get answer',
  );

  const sendImageMessage = (imageFile, question, subjects = []) => ask(
    { content: question || 'Analyzing image...', inputType: 'image', imageUrl: URL.createObjectURL(imageFile) },
    (chatId, onEvent) => chatAPI.askImage(chatId, imageFile, question, subjects, onEvent),
    'Failed to analyze image',
  );

  const sendVoiceMessage = (audioBlob, subjects = []) => ask(
    { content: 'Transcribing voice...', inputType: 'voice' },
    (chatId, onEvent) => chatAPI.askVoice(chatId, audioBlob, subjects, onEvent),
    'Voice transcription failed',
  );

  const deleteChat = async (chatId) => {
    try {
      await chatAPI.delete(chatId);
      setChats(prev => prev.filter(c => c._id !== chatId));
      if (activeChat?._id === chatId) setActiveChat(null);
      toast.success('Conversation deleted');
    } catch {
      toast.error('Failed to delete conversation');
    }
  };

  return (
    <ChatContext.Provider value={{
      chats, activeChat, loadingChats, chatsError, sendingChatId,
      sendingMessage: sendingChatId !== null,
      loadChats, loadChat, createChat, deleteChat,
      sendTextMessage, sendImageMessage, sendVoiceMessage,
      setActiveChat,
    }}>
      {children}
    </ChatContext.Provider>
  );
};
