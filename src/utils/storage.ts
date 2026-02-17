import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Match, Session, Stake, SharedFile } from '../types';
import { v4 as uuidv4 } from 'uuid';

const KEYS = {
  USERS: 'focusforge_users',
  MATCHES: 'focusforge_matches',
  SESSIONS: 'focusforge_sessions',
  STAKES: 'focusforge_stakes',
  FILES: 'focusforge_files',
  CURRENT_USER: 'focusforge_current_user',
};

const demoUsers: User[] = [
  { id: 'u1', name: 'Alex Chen', role: 'Full Stack Developer', bio: 'ADHD dev building SaaS products. Love deep work sprints.', focusAreas: ['Coding', 'System Design'], streak: 12, totalHours: 156, solBalance: 2.5, isOnline: true },
  { id: 'u2', name: 'Maya Rodriguez', role: 'UX Designer', bio: 'Designing accessible interfaces. Body doubling keeps me accountable.', focusAreas: ['Design', 'Research'], streak: 8, totalHours: 89, solBalance: 1.2, isOnline: true },
  { id: 'u3', name: 'Jordan Taylor', role: 'Technical Writer', bio: 'Writing docs and whitepapers. Need focus partners for long sessions.', focusAreas: ['Writing', 'Editing'], streak: 15, totalHours: 203, solBalance: 3.0, isOnline: false },
  { id: 'u4', name: 'Sam Park', role: 'Indie Hacker', bio: 'Building in public. Crypto + AI enthusiast.', focusAreas: ['Coding', 'Marketing'], streak: 5, totalHours: 67, solBalance: 5.5, isOnline: true },
  { id: 'u5', name: 'Riley Johnson', role: 'Data Scientist', bio: 'Analyzing patterns. Pomodoro technique changed my life.', focusAreas: ['Data Analysis', 'Python'], streak: 20, totalHours: 310, solBalance: 0.8, isOnline: true },
  { id: 'u6', name: 'Casey Lee', role: 'Product Manager', bio: 'Remote PM juggling multiple products.', focusAreas: ['Strategy', 'Documentation'], streak: 3, totalHours: 45, solBalance: 1.5, isOnline: false },
  { id: 'u7', name: 'Avery Smith', role: 'Content Creator', bio: 'YouTube + Newsletter. Need accountability for editing.', focusAreas: ['Video Editing', 'Scripting'], streak: 7, totalHours: 92, solBalance: 2.1, isOnline: true },
  { id: 'u8', name: 'Quinn Brown', role: 'DevOps Engineer', bio: 'Infrastructure as code. Focus sessions keep me on track.', focusAreas: ['Cloud', 'Automation'], streak: 9, totalHours: 134, solBalance: 4.2, isOnline: true },
  { id: 'u9', name: 'Skyler White', role: 'Mobile Developer', bio: 'React Native specialist. ADHD diagnosed last year.', focusAreas: ['React Native', 'UI Design'], streak: 11, totalHours: 178, solBalance: 1.8, isOnline: false },
  { id: 'u10', name: 'Drew Garcia', role: 'Blockchain Developer', bio: 'Solana ecosystem builder. Staking keeps me committed.', focusAreas: ['Rust', 'Web3'], streak: 25, totalHours: 420, solBalance: 10.5, isOnline: true },
];

const demoStakes: Stake[] = [
  { id: 's1', userId: 'u1', amount: 0.5, duration: 7, goal: 'Complete MVP features', status: 'active', startDate: new Date(Date.now() - 2 * 86400000).toISOString(), endDate: new Date(Date.now() + 5 * 86400000).toISOString() },
  { id: 's2', userId: 'u2', amount: 1.0, duration: 14, goal: 'Finish design system', status: 'active', startDate: new Date(Date.now() - 5 * 86400000).toISOString(), endDate: new Date(Date.now() + 9 * 86400000).toISOString() },
  { id: 's3', userId: 'u10', amount: 2.0, duration: 30, goal: 'Ship smart contract', status: 'completed', startDate: new Date(Date.now() - 35 * 86400000).toISOString(), endDate: new Date(Date.now() - 5 * 86400000).toISOString() },
];

const demoMatches: Match[] = [
  { id: 'm1', requesterId: 'u1', recipientId: 'u2', status: 'accepted', focusType: 'Coding', createdAt: new Date().toISOString() },
  { id: 'm2', requesterId: 'u4', recipientId: 'u1', status: 'pending', focusType: 'Marketing', createdAt: new Date().toISOString() },
];

export async function initializeDemoData() {
  const existing = await AsyncStorage.getItem(KEYS.USERS);
  if (!existing) {
    await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(demoUsers));
    await AsyncStorage.setItem(KEYS.STAKES, JSON.stringify(demoStakes));
    await AsyncStorage.setItem(KEYS.MATCHES, JSON.stringify(demoMatches));
    await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify([]));
    await AsyncStorage.setItem(KEYS.FILES, JSON.stringify([]));
    await AsyncStorage.setItem(KEYS.CURRENT_USER, 'u1');
  }
}

export async function getUsers(): Promise<User[]> {
  const data = await AsyncStorage.getItem(KEYS.USERS);
  return data ? JSON.parse(data) : [];
}

export async function getUserById(id: string): Promise<User | null> {
  const users = await getUsers();
  return users.find(u => u.id === id) || null;
}

export async function getCurrentUser(): Promise<User | null> {
  const id = await AsyncStorage.getItem(KEYS.CURRENT_USER);
  if (!id) return null;
  return getUserById(id);
}

export async function updateUser(user: User): Promise<void> {
  const users = await getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index >= 0) {
    users[index] = user;
    await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(users));
  }
}

export async function getMatches(): Promise<Match[]> {
  const data = await AsyncStorage.getItem(KEYS.MATCHES);
  const matches = data ? JSON.parse(data) : [];
  const users = await getUsers();
  return matches.map((m: Match) => ({
    ...m,
    requester: users.find(u => u.id === m.requesterId),
    recipient: users.find(u => u.id === m.recipientId),
  }));
}

export async function createMatch(match: Omit<Match, 'id' | 'createdAt'>): Promise<Match> {
  const matches = await getMatches();
  const newMatch: Match = {
    ...match,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(KEYS.MATCHES, JSON.stringify([...matches, newMatch]));
  return newMatch;
}

export async function updateMatch(match: Match): Promise<void> {
  const matches = await getMatches();
  const index = matches.findIndex(m => m.id === match.id);
  if (index >= 0) {
    matches[index] = match;
    await AsyncStorage.setItem(KEYS.MATCHES, JSON.stringify(matches));
  }
}

export async function deleteMatch(id: string): Promise<void> {
  const matches = await getMatches();
  await AsyncStorage.setItem(KEYS.MATCHES, JSON.stringify(matches.filter(m => m.id !== id)));
}

export async function getSessions(): Promise<Session[]> {
  const data = await AsyncStorage.getItem(KEYS.SESSIONS);
  const sessions = data ? JSON.parse(data) : [];
  const users = await getUsers();
  return sessions.map((s: Session) => ({
    ...s,
    participants: users.filter(u => s.participantIds.includes(u.id)),
  }));
}

export async function createSession(session: Omit<Session, 'id'>): Promise<Session> {
  const sessions = await getSessions();
  const newSession: Session = {
    ...session,
    id: uuidv4(),
  };
  await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify([...sessions, newSession]));
  return newSession;
}

export async function updateSession(session: Session): Promise<void> {
  const sessions = await getSessions();
  const index = sessions.findIndex(s => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
    await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
  }
}

export async function getStakes(): Promise<Stake[]> {
  const data = await AsyncStorage.getItem(KEYS.STAKES);
  const stakes = data ? JSON.parse(data) : [];
  const users = await getUsers();
  return stakes.map((s: Stake) => ({
    ...s,
    user: users.find(u => u.id === s.userId),
  }));
}

export async function createStake(stake: Omit<Stake, 'id'>): Promise<Stake> {
  const stakes = await getStakes();
  const newStake: Stake = {
    ...stake,
    id: uuidv4(),
  };
  await AsyncStorage.setItem(KEYS.STAKES, JSON.stringify([...stakes, newStake]));
  return newStake;
}

export async function updateStake(stake: Stake): Promise<void> {
  const stakes = await getStakes();
  const index = stakes.findIndex(s => s.id === stake.id);
  if (index >= 0) {
    stakes[index] = stake;
    await AsyncStorage.setItem(KEYS.STAKES, JSON.stringify(stakes));
  }
}

export async function getFiles(sessionId: string): Promise<SharedFile[]> {
  const data = await AsyncStorage.getItem(KEYS.FILES);
  const files = data ? JSON.parse(data) : [];
  return files.filter((f: SharedFile) => f.sessionId === sessionId);
}

export async function saveFile(file: SharedFile): Promise<void> {
  const data = await AsyncStorage.getItem(KEYS.FILES);
  const files = data ? JSON.parse(data) : [];
  await AsyncStorage.setItem(KEYS.FILES, JSON.stringify([...files, file]));
}