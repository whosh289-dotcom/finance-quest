// Quiz helpers for the browser. Class 12 commerce is the only level;
// there is no age selector. Questions, rotation state and grading all
// live in D1, so the browser only keeps an anonymous id for the player's cycle.

const USER_KEY = 'finance_quest_user_id_v1';

export const QUIZ_CLASS = 12;

export function gradeForClass(cls) {
  return Number(cls) >= 11 ? 'master' : 'beginner';
}

// Stable anonymous id. A fresh id starts a fresh cycle, which is the intended
// behaviour for a new browser profile.
export function getUserId() {
  try {
    const existing = localStorage.getItem(USER_KEY);
    if (existing && /^[a-f0-9-]{36}$/i.test(existing)) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(USER_KEY, created);
    return created;
  } catch {
    return '00000000-0000-4000-8000-000000000000';
  }
}

async function getJson(url, options) {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
}

export async function fetchTopics() {
  const params = new URLSearchParams({ class: String(QUIZ_CLASS), user: getUserId() });
  return getJson(`/api/ncert/topics?${params}`);
}

export async function fetchRound({ questionCount, fundamental, topics = [] }) {
  const params = new URLSearchParams();
  params.set('class', String(QUIZ_CLASS));
  params.set('questions', String(questionCount));
  params.set('fundamental', fundamental || 'MIX');
  if (topics.length) params.set('topics', topics.join(','));
  params.set('user', getUserId());
  return getJson(`/api/ncert/round?${params}`);
}

export async function submitAnswers(payload) {
  return getJson('/api/ncert/answers', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function fetchResult(roundId) {
  const params = new URLSearchParams({ round: roundId, user: getUserId() });
  return getJson(`/api/ncert/result?${params}`);
}
