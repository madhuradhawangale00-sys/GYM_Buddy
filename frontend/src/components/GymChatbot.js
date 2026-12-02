import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuthContext } from '../hooks/useAuthContext';
import { useWorkoutsContext } from '../hooks/useWorkoutsContext';
import { API_BASE_URL } from '../config';
import { parseJsonResponse } from '../utils/api';
import './GymChatbot.css';

const VISITOR_STORAGE_KEY = 'gym_buddy_chat_visitor_id';

const getOrCreateGuestVisitorId = () => {
  let existing = localStorage.getItem(VISITOR_STORAGE_KEY);
  if (!existing) {
    existing =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? `guest_${crypto.randomUUID()}`
        : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, existing);
  }
  return existing;
};

const STARTER_PROMPTS_AUTH = [
  'Analyze my logged workouts',
  'Suggest my next workout split',
  'How do I progressively overload?',
];

const STARTER_PROMPTS_GUEST = [
  '3-day beginner gym plan',
  'How much protein do I need?',
  'Best compound exercises',
];

const formatMarkdown = (text) => {
  if (!text) return null;

  let escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  escaped = escaped.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  escaped = escaped.replace(/^\s*[-*]\s+(.+)/gm, '&bull; $1');
  escaped = escaped.replace(/\n/g, '<br />');

  return <span dangerouslySetInnerHTML={{ __html: escaped }} />;
};

const GymChatbot = () => {
  const { user } = useAuthContext();
  const { workouts } = useWorkoutsContext();

  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState('');
  const [profileName, setProfileName] = useState('');
  const [workoutCount, setWorkoutCount] = useState(0);
  const [messages, setMessages] = useState([]);

  // Onboarding form
  const [nameInput, setNameInput] = useState('');
  const [fitnessLevel, setFitnessLevel] = useState('Intermediate');
  const [goalInput, setGoalInput] = useState('');
  const [onboardLoading, setOnboardLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');

  // Messaging
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const messagesEndRef = useRef(null);

  const buildHeaders = useCallback(
    (includeJson = false) => {
      const headers = {};
      if (includeJson) headers['Content-Type'] = 'application/json';
      if (user?.token) headers.Authorization = `Bearer ${user.token}`;
      return headers;
    },
    [user]
  );

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setError('');

    try {
      const guestVisitorId = getOrCreateGuestVisitorId();
      const query = user?.token ? '' : `?visitorId=${encodeURIComponent(guestVisitorId)}`;
      const res = await fetch(`${API_BASE_URL}/api/chat/history${query}`, {
        headers: buildHeaders(false),
      });

      if (res.status === 404) {
        setConversationId('');
        setMessages([]);
        setProfileName('');
        setWorkoutCount(0);
        return;
      }

      const data = await parseJsonResponse(res);
      if (res.ok && data.conversationId) {
        setConversationId(data.conversationId || '');
        setProfileName(data.name || '');
        setWorkoutCount(data.workoutCount || 0);
        setMessages(data.messages || []);
      } else if (res.ok) {
        setConversationId('');
        setMessages([]);
        setProfileName('');
        setWorkoutCount(data.workoutCount || 0);
      }
    } catch (err) {
      console.error('Failed to load gym chat history:', err);
    } finally {
      setHistoryLoading(false);
    }
  }, [user, buildHeaders]);

  // Pre-fill name when logged in and reload conversation whenever auth state changes
  useEffect(() => {
    if (user?.email) {
      const suggested = user.email.split('@')[0];
      setNameInput((prev) => prev || suggested);
    } else {
      setNameInput('');
    }
    loadHistory();
  }, [user, loadHistory]);

  // Keep workout count badge synced with dashboard workouts when logged in
  useEffect(() => {
    if (user && Array.isArray(workouts)) {
      setWorkoutCount(workouts.length);
    } else if (!user) {
      setWorkoutCount(0);
    }
  }, [user, workouts]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    if (!nameInput.trim() || !goalInput.trim()) return;

    setOnboardLoading(true);
    setError('');

    try {
      const guestVisitorId = getOrCreateGuestVisitorId();
      const res = await fetch(`${API_BASE_URL}/api/chat/onboard`, {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify({
          name: nameInput.trim(),
          fitnessLevel,
          goal: goalInput.trim(),
          visitorId: guestVisitorId,
        }),
      });

      const data = await parseJsonResponse(res);
      if (res.ok) {
        setConversationId(data.conversationId);
        setProfileName(data.name);
        setWorkoutCount(data.workoutCount || 0);
        setMessages(data.messages || []);
      } else {
        setError(data.error || 'Could not start coaching session.');
      }
    } catch (err) {
      setError(err.message || 'Network error while connecting to AI Coach.');
    } finally {
      setOnboardLoading(false);
    }
  };

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isTyping || !conversationId) return;

    setInputText('');
    setError('');
    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: trimmed, createdAt: new Date().toISOString() },
    ]);
    setIsTyping(true);

    try {
      const guestVisitorId = getOrCreateGuestVisitorId();
      const res = await fetch(`${API_BASE_URL}/api/chat/message`, {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify({
          conversationId,
          visitorId: guestVisitorId,
          message: trimmed,
        }),
      });

      const data = await parseJsonResponse(res);
      if (res.ok) {
        setMessages((prev) => [
          ...prev,
          data.message || {
            sender: 'ai',
            text: data.reply,
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            text: `Error: ${data.error || 'Failed to get response.'}`,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'Connection lost. Make sure the Workout Buddy server is running.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputText);
  };

  const handleReset = async () => {
    if (!window.confirm('Reset your AI Coach goal and clear this chat?')) return;

    try {
      const guestVisitorId = getOrCreateGuestVisitorId();
      const query = user?.token ? '' : `?visitorId=${encodeURIComponent(guestVisitorId)}`;
      await fetch(`${API_BASE_URL}/api/chat/reset${query}`, {
        method: 'DELETE',
        headers: buildHeaders(false),
      });
    } catch (err) {
      console.error('Failed to reset chat:', err);
    }

    setConversationId('');
    setMessages([]);
    setProfileName('');
    setGoalInput('');
  };

  const copyMessage = (text, idx) => {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedIndex(idx);
        setTimeout(() => setCopiedIndex(null), 1800);
      })
      .catch(() => {});
  };

  const quickPrompts = user ? STARTER_PROMPTS_AUTH : STARTER_PROMPTS_GUEST;

  return (
    <>
      {isOpen && (
        <div
          className="gym-chat-widget"
          role="dialog"
          aria-label="Workout Buddy AI Coach"
        >
          <div className="gym-chat-header">
            <div className="gym-chat-header-info">
              <h3 className="gym-chat-title">Workout Buddy AI</h3>
              <span className="gym-chat-badge">
                {user
                  ? workoutCount > 0
                    ? `Workout-Aware (${workoutCount} logged)`
                    : `Coach for ${profileName || user.email}`
                  : profileName
                  ? `Coaching ${profileName}`
                  : 'Fitness & Form Guide'}
              </span>
            </div>
            <div className="gym-chat-header-actions">
              {conversationId && (
                <button
                  type="button"
                  className="gym-chat-icon-btn"
                  onClick={handleReset}
                  title="Reset goal & chat"
                  aria-label="Reset chat"
                >
                  &#8635;
                </button>
              )}
              <button
                type="button"
                className="gym-chat-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                &times;
              </button>
            </div>
          </div>

          {!conversationId ? (
            <div className="gym-chat-onboard">
              {historyLoading ? (
                <div className="gym-chat-status">Loading your AI coach...</div>
              ) : (
                <form onSubmit={handleOnboardSubmit}>
                  <p className="gym-chat-onboard-intro">
                    Set your fitness profile to get personalized training splits,
                    progressive overload guidance, and workout analysis.
                  </p>

                  <div className="gym-chat-field">
                    <label htmlFor="gym-chat-name">Your Name</label>
                    <input
                      id="gym-chat-name"
                      type="text"
                      placeholder="e.g. Alex"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      required
                    />
                  </div>

                  <div className="gym-chat-field">
                    <label htmlFor="gym-chat-level">Experience Level</label>
                    <select
                      id="gym-chat-level"
                      value={fitnessLevel}
                      onChange={(e) => setFitnessLevel(e.target.value)}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>

                  <div className="gym-chat-field">
                    <label htmlFor="gym-chat-goal">Fitness Goal</label>
                    <textarea
                      id="gym-chat-goal"
                      rows="3"
                      placeholder="e.g. Build upper-body strength, hit a 100kg squat, stay consistent 4x/week..."
                      value={goalInput}
                      onChange={(e) => setGoalInput(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="gym-chat-submit-btn"
                    disabled={onboardLoading}
                  >
                    {onboardLoading ? 'Setting Up Coach...' : 'Start Coaching'}
                  </button>

                  {error && <div className="gym-chat-error">{error}</div>}
                </form>
              )}
            </div>
          ) : (
            <>
              <div className="gym-chat-messages" aria-live="polite">
                {historyLoading ? (
                  <div className="gym-chat-status">Syncing chat history...</div>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={msg._id || idx}
                      className={`gym-chat-bubble ${
                        msg.sender === 'user' ? 'user' : 'ai'
                      }`}
                    >
                      {formatMarkdown(msg.text)}
                      {msg.sender === 'ai' && (
                        <button
                          type="button"
                          className="gym-chat-copy-btn"
                          onClick={() => copyMessage(msg.text, idx)}
                          title="Copy reply"
                          aria-label="Copy reply"
                        >
                          {copiedIndex === idx ? '✓' : '⧉'}
                        </button>
                      )}
                    </div>
                  ))
                )}

                {isTyping && (
                  <div className="gym-chat-typing" aria-label="AI is typing">
                    <span />
                    <span />
                    <span />
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {messages.length <= 2 && !isTyping && (
                <div className="gym-chat-prompts">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="gym-chat-chip"
                      onClick={() => sendMessage(prompt)}
                      disabled={isTyping}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              <form className="gym-chat-input-form" onSubmit={handleFormSubmit}>
                <input
                  type="text"
                  placeholder="Ask about workouts, form, sets..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={isTyping || historyLoading}
                  required
                />
                <button
                  type="submit"
                  className="gym-chat-send-btn"
                  disabled={isTyping || historyLoading || !inputText.trim()}
                >
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        className="gym-chat-launcher"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close AI Workout Coach' : 'Open AI Workout Coach'}
        title="Workout Buddy AI Coach"
      >
        {isOpen ? (
          <svg viewBox="0 0 24 24">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        )}
      </button>
    </>
  );
};

export default GymChatbot;
