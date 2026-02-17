export interface User {
  id: string;
  name: string;
  role: string;
  bio: string;
  focusAreas: string[];
  streak: number;
  totalHours: number;
  solBalance: number;
  avatar?: string;
  isOnline: boolean;
}

export interface Match {
  id: string;
  requesterId: string;
  recipientId: string;
  status: 'pending' | 'accepted' | 'declined';
  focusType: string;
  createdAt: string;
  requester?: User;
  recipient?: User;
}

export interface Session {
  id: string;
  participantIds: string[];
  startTime: string;
  duration: number;
  status: 'active' | 'completed' | 'cancelled';
  focusType: string;
  pomodoroData: {
    workDuration: number;
    breakDuration: number;
    currentPhase: 'work' | 'break';
    timeRemaining: number;
    isRunning: boolean;
  };
  participants?: User[];
}

export interface Stake {
  id: string;
  userId: string;
  amount: number;
  duration: number;
  goal: string;
  status: 'active' | 'completed' | 'forfeited';
  startDate: string;
  endDate: string;
  user?: User;
}

export interface SharedFile {
  id: string;
  sessionId: string;
  uri: string;
  name: string;
  type: string;
  size: number;
  content?: string;
  uploadedAt: string;
  uploadedBy: string;
}

export type RootStackParamList = {
  Home: undefined;
  Match: undefined;
  Session: { sessionId: string };
  Staking: undefined;
  Profile: undefined;
};