const Chat = require('../models/Chat');
const User = require('../models/User');
const { solveTextDoubt, solveImageDoubt, solveVoiceDoubt, detectSubject } = require('../services/geminiService');
const { transcribeAudio, isSpeechServiceAvailable } = require('../services/speechService');
const { respondWithAnswer } = require('../services/answerStream');
const { parseSubjects } = require('../services/subjects');
const fs = require('fs');

// @desc    Get all chats for current user
// @route   GET /api/chats
const getChats = async (req, res) => {
  const chats = await Chat.find({ user: req.user._id, isArchived: false })
    .select('title subject lastActivity messages createdAt')
    .sort({ lastActivity: -1 });

  const chatSummaries = chats.map(chat => ({
    _id: chat._id,
    title: chat.title,
    subject: chat.subject,
    lastActivity: chat.lastActivity,
    messageCount: chat.messages.length,
    lastMessage: chat.messages.length > 0
      ? chat.messages[chat.messages.length - 1].content.substring(0, 100)
      : '',
    createdAt: chat.createdAt,
  }));

  res.json({ success: true, chats: chatSummaries });
};

// @desc    Get a single chat with all messages
// @route   GET /api/chats/:id
const getChatById = async (req, res) => {
  const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    return res.status(404).json({ success: false, message: 'Chat not found' });
  }
  res.json({ success: true, chat });
};

// @desc    Create a new chat
// @route   POST /api/chats
const createChat = async (req, res) => {
  const { subject } = req.body;
  const chat = await Chat.create({ user: req.user._id, subject: subject || 'General' });
  res.status(201).json({ success: true, chat });
};

// @desc    Delete a chat
// @route   DELETE /api/chats/:id
const deleteChat = async (req, res) => {
  const chat = await Chat.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    return res.status(404).json({ success: false, message: 'Chat not found' });
  }
  res.json({ success: true, message: 'Chat deleted successfully' });
};

// @desc    Get user statistics for the dashboard
// @route   GET /api/chats/stats
const getStats = async (req, res) => {
  const chats = await Chat.find({ user: req.user._id, isArchived: false });

  const subjectCounts = {};
  let totalMessages = 0;

  chats.forEach(chat => {
    subjectCounts[chat.subject] = (subjectCounts[chat.subject] || 0) + 1;
    totalMessages += chat.messages.filter(m => m.role === 'user').length;
  });

  res.json({
    success: true,
    stats: {
      totalChats: chats.length,
      totalDoubts: totalMessages,
      subjectBreakdown: subjectCounts,
    },
  });
};

// The picked subjects, or the chat's own subject when none were picked
const promptSubject = (picked, chat) => (picked.length > 0 ? picked.join(', ') : chat.subject);

// Label a new chat: the one subject that was picked, otherwise a detected one
const labelNewChat = (chat, picked, text) => {
  if (chat.messages.length === 0 && chat.subject === 'General') {
    chat.subject = picked.length === 1 ? picked[0] : detectSubject(text);
  }
};

const saveAnswer = async (chat, userId, userMessage, answer) => {
  chat.messages.push(userMessage);
  chat.messages.push({ role: 'assistant', content: answer, inputType: userMessage.inputType });
  await chat.save();
  await User.findByIdAndUpdate(userId, { $inc: { totalDoubts: 1 } });

  const [savedUserMessage, assistantMessage] = chat.messages.slice(-2);
  return {
    userMessage: savedUserMessage,
    assistantMessage,
    title: chat.title,
    subject: chat.subject,
  };
};

// @desc    Ask a text doubt in a chat
// @route   POST /api/chats/:id/text
const askTextDoubt = async (req, res) => {
  const { question, subject } = req.body;

  if (typeof question !== 'string' || question.trim() === '') {
    return res.status(400).json({ success: false, message: 'Question cannot be empty' });
  }

  const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    return res.status(404).json({ success: false, message: 'Chat not found' });
  }

  const picked = parseSubjects(subject);
  const recentHistory = chat.messages.slice(-10);
  labelNewChat(chat, picked, question);

  await respondWithAnswer(req, res, async ({ onToken }) => {
    const answer = await solveTextDoubt(question, promptSubject(picked, chat), recentHistory, onToken);
    return saveAnswer(chat, req.user._id, { role: 'user', content: question, inputType: 'text' }, answer);
  });
};

// @desc    Ask an image-based doubt
// @route   POST /api/chats/:id/image
const askImageDoubt = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Image file is required' });
  }

  const { question, subject } = req.body;
  const imagePath = req.file.path;
  const removeImage = () => { if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath); };

  const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    removeImage();
    return res.status(404).json({ success: false, message: 'Chat not found' });
  }

  const picked = parseSubjects(subject);

  await respondWithAnswer(req, res, async ({ onToken }) => {
    try {
      const answer = await solveImageDoubt(imagePath, question, promptSubject(picked, chat), onToken);
      labelNewChat(chat, picked, question || 'Image analysis');
      return await saveAnswer(chat, req.user._id, {
        role: 'user',
        content: question || 'Please analyze this image and solve/explain it.',
        inputType: 'image',
        imageUrl: `/uploads/images/${req.file.filename}`,
      }, answer);
    } catch (error) {
      removeImage();
      throw error;
    }
  });
};

// @desc    Ask a voice doubt
// @route   POST /api/chats/:id/voice
const askVoiceDoubt = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Audio file is required' });
  }

  const audioPath = req.file.path;
  const removeAudio = () => { if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath); };

  if (!isSpeechServiceAvailable()) {
    removeAudio();
    return res.status(503).json({
      success: false,
      message: 'Speech-to-text service not configured. Please add your AssemblyAI API key.',
    });
  }

  const { subject } = req.body;

  const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
  if (!chat) {
    removeAudio();
    return res.status(404).json({ success: false, message: 'Chat not found' });
  }

  const picked = parseSubjects(subject);
  const recentHistory = chat.messages.slice(-10);

  await respondWithAnswer(req, res, async ({ onToken, onTranscript }) => {
    try {
      const transcript = await transcribeAudio(audioPath);
      onTranscript?.(transcript);
      labelNewChat(chat, picked, transcript);

      const answer = await solveVoiceDoubt(transcript, promptSubject(picked, chat), recentHistory, onToken);
      const saved = await saveAnswer(chat, req.user._id, {
        role: 'user',
        content: transcript,
        inputType: 'voice',
        voiceUrl: `/uploads/audio/${req.file.filename}`,
        transcript,
      }, answer);
      return { transcript, ...saved };
    } catch (error) {
      removeAudio();
      throw error;
    }
  });
};

module.exports = {
  getChats, getChatById, createChat, deleteChat, getStats,
  askTextDoubt, askImageDoubt, askVoiceDoubt,
};

