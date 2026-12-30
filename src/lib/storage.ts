import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { getTodayDateKey, sanitizePreview } from './language';
import {
  FREE_DAILY_LIMIT,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_PREVIEW_LENGTH,
  MAX_TITLE_LENGTH,
  type ChatMessage,
  type ConversationRecord,
  type DailyUsageState,
  type ToolId,
  type UserPreferences,
} from './types';

const LOCAL_PREFS_KEY = 'sahla_ai_prefs_v1';
const LOCAL_CONVS_KEY = 'sahla_ai_convs_v1';
const LOCAL_MSGS_KEY = 'sahla_ai_msgs_v1';
const LOCAL_USAGE_KEY = 'sahla_ai_usage_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  uiLanguage: 'en',
  responseLanguage: 'auto',
  autoDetect: true,
  theme: 'dark',
  plan: 'free',
};

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function loadLocalPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      uiLanguage: parsed.uiLanguage === 'ar' || parsed.uiLanguage === 'fr' || parsed.uiLanguage === 'es' ? parsed.uiLanguage : 'en',
      responseLanguage: parsed.responseLanguage || 'auto',
      autoDetect: parsed.autoDetect !== false,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      plan: 'free',
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function saveLocalPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalConversations(): ConversationRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_CONVS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as ConversationRecord[];
    return Array.isArray(list) ? list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) : [];
  } catch {
    return [];
  }
}

export function saveLocalConversations(convs: ConversationRecord[]): void {
  try {
    localStorage.setItem(LOCAL_CONVS_KEY, JSON.stringify(convs.slice(0, 60)));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalMessages(conversationId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(LOCAL_MSGS_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, ChatMessage[]>;
    return Array.isArray(map[conversationId]) ? map[conversationId] : [];
  } catch {
    return [];
  }
}

export function saveLocalMessages(conversationId: string, messages: ChatMessage[]): void {
  try {
    const raw = localStorage.getItem(LOCAL_MSGS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ChatMessage[]>) : {};
    map[conversationId] = messages;
    localStorage.setItem(LOCAL_MSGS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function deleteLocalConversation(conversationId: string): void {
  const nextConvs = loadLocalConversations().filter((c) => c.id !== conversationId);
  saveLocalConversations(nextConvs);
  try {
    const raw = localStorage.getItem(LOCAL_MSGS_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, ChatMessage[]>;
    delete map[conversationId];
    localStorage.setItem(LOCAL_MSGS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function clearAllLocalHistory(): void {
  localStorage.removeItem(LOCAL_CONVS_KEY);
  localStorage.removeItem(LOCAL_MSGS_KEY);
}

export function loadLocalUsage(): DailyUsageState {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(LOCAL_USAGE_KEY);
    if (!raw) return { dateKey: today, count: 0, limit: FREE_DAILY_LIMIT };
    const parsed = JSON.parse(raw) as DailyUsageState;
    if (parsed.dateKey !== today) {
      return { dateKey: today, count: 0, limit: FREE_DAILY_LIMIT };
    }
    return {
      dateKey: today,
      count: Math.max(0, Math.min(FREE_DAILY_LIMIT, Number(parsed.count) || 0)),
      limit: FREE_DAILY_LIMIT,
    };
  } catch {
    return { dateKey: today, count: 0, limit: FREE_DAILY_LIMIT };
  }
}

export function saveLocalUsage(usage: DailyUsageState): void {
  try {
    localStorage.setItem(LOCAL_USAGE_KEY, JSON.stringify(usage));
  } catch {
    // ignore
  }
}

// --- Firestore Operations (Authenticated Users Only) ---

export async function ensureUserProfile(uid: string, fallbackPrefs: UserPreferences): Promise<UserPreferences> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uiLanguage: data.uiLanguage || fallbackPrefs.uiLanguage,
        responseLanguage: data.responseLanguage || fallbackPrefs.responseLanguage,
        autoDetect: typeof data.autoDetect === 'boolean' ? data.autoDetect : fallbackPrefs.autoDetect,
        theme: data.theme === 'light' ? 'light' : 'dark',
        plan: 'free',
      };
    }

    const displayName = (auth.currentUser?.displayName || auth.currentUser?.email?.split('@')[0] || 'SAHLA User')
      .trim()
      .slice(0, MAX_DISPLAY_NAME_LENGTH) || 'SAHLA User';

    await setDoc(ref, {
      ownerId: uid,
      displayName,
      uiLanguage: fallbackPrefs.uiLanguage,
      responseLanguage: fallbackPrefs.responseLanguage,
      autoDetect: fallbackPrefs.autoDetect,
      theme: fallbackPrefs.theme,
      plan: 'free',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...fallbackPrefs, plan: 'free' };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateRemotePreferences(uid: string, prefs: UserPreferences): Promise<void> {
  const path = `users/${uid}`;
  try {
    const displayName = (auth.currentUser?.displayName || auth.currentUser?.email?.split('@')[0] || 'SAHLA User')
      .trim()
      .slice(0, MAX_DISPLAY_NAME_LENGTH) || 'SAHLA User';

    await updateDoc(doc(db, 'users', uid), {
      displayName,
      uiLanguage: prefs.uiLanguage,
      responseLanguage: prefs.responseLanguage,
      autoDetect: prefs.autoDetect,
      theme: prefs.theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchRemoteConversations(uid: string): Promise<ConversationRecord[]> {
  const path = `users/${uid}/conversations`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || 'Conversation'),
        tool: (data.tool || 'chat') as ToolId,
        language: String(data.language || 'en'),
        lastMessagePreview: String(data.lastMessagePreview || ''),
        messageCount: Number(data.messageCount) || 0,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRemoteMessages(uid: string, conversationId: string): Promise<ChatMessage[]> {
  const path = `users/${uid}/conversations/${conversationId}/messages`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        conversationId,
        role: data.role === 'assistant' ? 'assistant' : 'user',
        content: String(data.content || ''),
        language: String(data.language || 'en'),
        tool: (data.tool || 'chat') as ToolId,
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRemoteConversation(uid: string, conv: ConversationRecord): Promise<void> {
  const path = `users/${uid}/conversations/${conv.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'conversations', conv.id), {
      ownerId: uid,
      title: conv.title.slice(0, MAX_TITLE_LENGTH) || 'New Conversation',
      tool: conv.tool,
      language: conv.language.slice(0, 16) || 'en',
      lastMessagePreview: sanitizePreview(conv.lastMessagePreview, MAX_PREVIEW_LENGTH),
      messageCount: Math.max(0, Math.min(5000, Math.floor(conv.messageCount))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRemoteConversation(
  uid: string,
  conversationId: string,
  patch: { title?: string; language?: string; lastMessagePreview: string; messageCount: number },
): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}`;
  try {
    const updatePayload: Record<string, unknown> = {
      lastMessagePreview: sanitizePreview(patch.lastMessagePreview, MAX_PREVIEW_LENGTH),
      messageCount: Math.max(0, Math.min(5000, Math.floor(patch.messageCount))),
      updatedAt: serverTimestamp(),
    };
    if (patch.title) updatePayload.title = patch.title.slice(0, MAX_TITLE_LENGTH);
    if (patch.language) updatePayload.language = patch.language.slice(0, 16);
    await updateDoc(doc(db, 'users', uid, 'conversations', conversationId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createRemoteMessage(uid: string, msg: ChatMessage): Promise<void> {
  const path = `users/${uid}/conversations/${msg.conversationId}/messages/${msg.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'conversations', msg.conversationId, 'messages', msg.id), {
      ownerId: uid,
      conversationId: msg.conversationId,
      role: msg.role,
      content: msg.content.slice(0, MAX_MESSAGE_LENGTH),
      language: msg.language.slice(0, 16) || 'en',
      tool: msg.tool,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRemoteConversation(uid: string, conversationId: string): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}`;
  try {
    const msgsQuery = query(
      collection(db, `${path}/messages`),
      where('ownerId', '==', uid),
      limit(120),
    );
    const msgsSnap = await getDocs(msgsQuery);
    const batch = writeBatch(db);
    msgsSnap.docs.forEach((m) => batch.delete(m.ref));
    batch.delete(doc(db, 'users', uid, 'conversations', conversationId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllRemoteConversations(uid: string): Promise<void> {
  const convs = await fetchRemoteConversations(uid);
  for (const conv of convs) {
    await deleteRemoteConversation(uid, conv.id);
  }
}

export async function fetchRemoteUsage(uid: string): Promise<DailyUsageState> {
  const today = getTodayDateKey();
  const path = `users/${uid}/usage/${today}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'usage', today));
    if (!snap.exists()) {
      return { dateKey: today, count: 0, limit: FREE_DAILY_LIMIT };
    }
    const data = snap.data();
    return {
      dateKey: today,
      count: Number(data.count) || 0,
      limit: Number(data.limit) || FREE_DAILY_LIMIT,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function incrementRemoteUsage(uid: string): Promise<DailyUsageState> {
  const today = getTodayDateKey();
  const path = `users/${uid}/usage/${today}`;
  try {
    const ref = doc(db, 'users', uid, 'usage', today);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        dateKey: today,
        count: 1,
        limit: FREE_DAILY_LIMIT,
        updatedAt: serverTimestamp(),
      });
      return { dateKey: today, count: 1, limit: FREE_DAILY_LIMIT };
    }
    const current = Number(snap.data().count) || 0;
    const next = Math.min(FREE_DAILY_LIMIT, current + 1);
    if (next > current) {
      await updateDoc(ref, {
        count: next,
        updatedAt: serverTimestamp(),
      });
    }
    return { dateKey: today, count: next, limit: FREE_DAILY_LIMIT };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function safeDeleteSingleDoc(uid: string, convId: string, msgId: string): Promise<void> {
  const path = `users/${uid}/conversations/${convId}/messages/${msgId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'conversations', convId, 'messages', msgId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
