import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto logout when a session expires. Without a stored token this is a failed
// login, which the form reports itself.
const handleUnauthorized = () => {
  if (!localStorage.getItem('token')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) handleUnauthorized();
    return Promise.reject(error);
  }
);

// Posts a question and reads the answer as it is written (axios can't stream in
// the browser). Calls onEvent for every server event and resolves with the last
// one, which holds the saved messages.
const streamAnswer = async (path, body, onEvent) => {
  const isForm = body instanceof FormData;
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'text/event-stream',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    },
    body: isForm ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(150000),
  });

  if (!response.ok) {
    if (response.status === 401) handleUnauthorized();
    const data = await response.json().catch(() => null);
    throw new Error(data?.message || 'The server could not be reached. Please try again.');
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  for (;;) {
    const { value, done } = await reader.read();
    if (done) throw new Error('The connection dropped before the answer finished. Please try again.');

    buffer += value;
    const events = buffer.split('\n\n');
    buffer = events.pop();

    for (const raw of events) {
      const event = JSON.parse(raw.replace(/^data: /, ''));
      if (event.type === 'error') throw new Error(event.message);
      if (event.type === 'done') return event;
      onEvent(event);
    }
  }
};

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

export const chatAPI = {
  getAll: () => api.get('/chats'),
  getById: (id) => api.get(`/chats/${id}`),
  create: (data = {}) => api.post('/chats', data),
  delete: (id) => api.delete(`/chats/${id}`),
  getStats: () => api.get('/chats/stats'),

  // subjects is an array; an empty one lets the server decide
  askText: (chatId, question, subjects, onEvent) =>
    streamAnswer(`/chats/${chatId}/text`, { question, subject: subjects.join(',') }, onEvent),

  askImage: (chatId, imageFile, question, subjects, onEvent) => {
    const form = new FormData();
    form.append('image', imageFile);
    if (question) form.append('question', question);
    if (subjects.length) form.append('subject', subjects.join(','));
    return streamAnswer(`/chats/${chatId}/image`, form, onEvent);
  },

  askVoice: (chatId, audioBlob, subjects, onEvent) => {
    const form = new FormData();
    form.append('audio', audioBlob, 'voice_recording.webm');
    if (subjects.length) form.append('subject', subjects.join(','));
    return streamAnswer(`/chats/${chatId}/voice`, form, onEvent);
  },
};

export default api;
