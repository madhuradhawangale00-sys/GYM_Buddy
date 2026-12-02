const mongoose = require('mongoose');
const Groq = require('groq-sdk');
const ChatConversation = require('../models/chatConversationModel');
const ChatMessage = require('../models/chatMessageModel');
const Workout = require('../models/workoutModel');
const { GROQ_MODEL, SYSTEM_PROMPT } = require('../config/chatbot');

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY || process.env.GROQ_API_URI;
  return apiKey ? new Groq({ apiKey }) : null;
};

const resolveIdentity = (req, bodyOrQueryVisitorId) => {
  if (req.user && req.user._id) {
    return {
      userId: req.user._id,
      visitorId: `user_${req.user._id.toString()}`,
    };
  }
  return {
    userId: null,
    visitorId: (bodyOrQueryVisitorId || '').trim(),
  };
};

const buildWorkoutSummary = async (userId) => {
  if (!userId) {
    return { summary: 'User is chatting as a guest (not logged in yet).', count: 0 };
  }

  const workouts = await Workout.find({ user_id: userId.toString() })
    .sort({ createdAt: -1 })
    .limit(15);

  if (!workouts.length) {
    return { summary: 'Logged-in user has not logged any workouts yet.', count: 0 };
  }

  const lines = workouts.map(
    (w) => `- ${w.title}: ${w.load} kg x ${w.reps} reps`
  );

  return {
    summary: `Recent logged workouts in Workout Buddy (${workouts.length}):\n${lines.join('\n')}`,
    count: workouts.length,
  };
};

// POST /api/chat/onboard
const onboardChat = async (req, res) => {
  const { name, fitnessLevel, goal, visitorId: rawVisitorId } = req.body;

  try {
    if (!name || !goal) {
      return res.status(400).json({ error: 'Name and fitness goal are required.' });
    }

    const { userId, visitorId } = resolveIdentity(req, rawVisitorId);
    if (!visitorId) {
      return res.status(400).json({ error: 'Visitor identifier is required.' });
    }

    const level = (fitnessLevel || 'Intermediate').trim();

    let conversation = await ChatConversation.findOne(
      userId ? { userId } : { visitorId }
    ).sort({ createdAt: -1 });

    if (conversation) {
      conversation.name = name.trim();
      conversation.fitnessLevel = level;
      conversation.goal = goal.trim();
      if (userId) conversation.userId = userId;
      await conversation.save();
    } else {
      conversation = await ChatConversation.create({
        userId: userId || undefined,
        visitorId,
        name: name.trim(),
        fitnessLevel: level,
        goal: goal.trim(),
      });
    }

    const { count: workoutCount } = await buildWorkoutSummary(userId);
    const workoutHint = userId
      ? workoutCount > 0
        ? ` I can see **${workoutCount}** recent workout${workoutCount === 1 ? '' : 's'} in your log—ask me to analyze your lifts or plan your next session!`
        : ' Log your first workout on the dashboard and I can tailor progression tips to your lifts.'
      : ' Sign in anytime so I can tailor coaching directly to your logged workouts.';

    const initialGreeting = `Hey **${conversation.name}**! I'm your **Workout Buddy AI Coach**. With your **${conversation.fitnessLevel}** level and goal to **"${conversation.goal}"**, I'm ready to help.${workoutHint}`;

    const existingMessages = await ChatMessage.countDocuments({
      conversationId: conversation._id,
    });

    if (existingMessages === 0) {
      await ChatMessage.create({
        conversationId: conversation._id,
        sender: 'ai',
        text: initialGreeting,
      });
    }

    const messages = await ChatMessage.find({
      conversationId: conversation._id,
    }).sort({ createdAt: 1 });

    return res.status(201).json({
      conversationId: conversation._id,
      visitorId: conversation.visitorId,
      name: conversation.name,
      fitnessLevel: conversation.fitnessLevel,
      goal: conversation.goal,
      workoutCount,
      messages,
    });
  } catch (err) {
    console.error('Error in onboardChat:', err);
    return res.status(500).json({ error: 'Failed to initialize chat session.' });
  }
};

// GET /api/chat/history
const getChatHistory = async (req, res) => {
  try {
    const { userId, visitorId } = resolveIdentity(req, req.query.visitorId);

    if (!userId && !visitorId) {
      return res.status(400).json({ error: 'visitorId or auth token is required.' });
    }

    const conversation = await ChatConversation.findOne(
      userId ? { userId } : { visitorId }
    ).sort({ createdAt: -1 });

    const { count: workoutCount } = await buildWorkoutSummary(userId);

    if (!conversation) {
      return res.status(200).json({
        active: false,
        conversationId: '',
        visitorId,
        name: '',
        fitnessLevel: 'Intermediate',
        goal: '',
        workoutCount,
        messages: [],
      });
    }

    const messages = await ChatMessage.find({
      conversationId: conversation._id,
    }).sort({ createdAt: 1, _id: 1 });

    return res.status(200).json({
      active: true,
      conversationId: conversation._id,
      visitorId: conversation.visitorId,
      name: conversation.name,
      fitnessLevel: conversation.fitnessLevel,
      goal: conversation.goal,
      workoutCount,
      messages,
    });
  } catch (err) {
    console.error('Error in getChatHistory:', err);
    return res.status(500).json({ error: 'Failed to load chat history.' });
  }
};

// POST /api/chat/message
const sendChatMessage = async (req, res) => {
  const { conversationId, visitorId: rawVisitorId, message } = req.body;

  try {
    if (!conversationId || !message || !message.trim()) {
      return res.status(400).json({ error: 'conversationId and message are required.' });
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ error: 'Invalid conversationId.' });
    }

    const { userId, visitorId } = resolveIdentity(req, rawVisitorId);
    const conversation = await ChatConversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    // Verify ownership by authenticated user or matching guest visitorId
    const ownsConversation = userId
      ? conversation.userId?.toString() === userId.toString() || conversation.visitorId === visitorId
      : conversation.visitorId === visitorId;

    if (!ownsConversation) {
      return res.status(403).json({ error: 'Not authorized for this conversation.' });
    }

    const recentMessages = await ChatMessage.find({ conversationId })
      .sort({ createdAt: -1, _id: -1 })
      .limit(20);

    const formattedHistory = recentMessages.reverse().map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text,
    }));

    const userMsgText = message.trim();
    const { summary: workoutSummary } = await buildWorkoutSummary(userId);
    const userContext = [
      `User Name: ${conversation.name}`,
      `Fitness Level: ${conversation.fitnessLevel}`,
      `Primary Goal: ${conversation.goal}`,
      workoutSummary,
    ].join('\n');

    const promptMessages = [
      { role: 'system', content: `${SYSTEM_PROMPT}\n\n${userContext}` },
      ...formattedHistory,
      { role: 'user', content: userMsgText },
    ];

    const groq = getGroqClient();
    if (!groq) {
      return res.status(503).json({
        error:
          'The AI coach is not configured yet (GROQ_API_KEY is missing on the server). Add GROQ_API_KEY to your backend environment variables to enable personalized coaching.',
      });
    }

    let aiReplyText = '';
    try {
      const completion = await groq.chat.completions.create({
        model: process.env.GROQ_MODEL || GROQ_MODEL,
        messages: promptMessages,
        max_tokens: 1024,
        temperature: 0.7,
      });
      aiReplyText = completion.choices[0]?.message?.content?.trim() || '';
      if (!aiReplyText) {
        return res.status(502).json({
          error: "I couldn't generate a response right now. Please try again.",
        });
      }
    } catch (err) {
      console.error('Groq API error:', err);
      return res.status(502).json({
        error: "I'm having trouble reaching the AI coach right now. Please try again in a moment.",
      });
    }

    await ChatMessage.create({
      conversationId,
      sender: 'user',
      text: userMsgText,
    });

    const aiMessage = await ChatMessage.create({
      conversationId,
      sender: 'ai',
      text: aiReplyText,
    });

    return res.status(200).json({
      reply: aiReplyText,
      message: aiMessage,
    });
  } catch (err) {
    console.error('Error in sendChatMessage:', err);
    return res.status(500).json({ error: 'Server error while generating reply.' });
  }
};

// DELETE /api/chat/reset
const resetChat = async (req, res) => {
  try {
    const { userId, visitorId } = resolveIdentity(req, req.query.visitorId || req.body?.visitorId);

    if (!userId && !visitorId) {
      return res.status(400).json({ error: 'visitorId or auth token is required.' });
    }

    const conversations = await ChatConversation.find(
      userId ? { userId } : { visitorId }
    ).select('_id');

    const ids = conversations.map((c) => c._id);
    if (ids.length > 0) {
      await ChatMessage.deleteMany({ conversationId: { $in: ids } });
      await ChatConversation.deleteMany({ _id: { $in: ids } });
    }

    return res.status(200).json({ message: 'Chat session reset successfully.' });
  } catch (err) {
    console.error('Error in resetChat:', err);
    return res.status(500).json({ error: 'Failed to reset chat session.' });
  }
};

module.exports = {
  onboardChat,
  getChatHistory,
  sendChatMessage,
  resetChat,
};
