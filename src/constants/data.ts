export interface Partner {
  id: string;
  name: string;
  role: string;
  focusTopic: string;
  streak: number;
  isOnline: boolean;
  avatar: string;
}

export interface Stake {
  id: string;
  amount: number;
  goal: string;
  deadline: string;
  status: 'active' | 'completed' | 'failed';
  createdAt: string;
}

export interface FocusSession {
  id: string;
  partnerId?: string;
  duration: number;
  completed: boolean;
  date: string;
}

export const DEMO_PARTNERS: Partner[] = [
  {
    id: '1',
    name: 'Sarah Chen',
    role: 'UX Designer',
    focusTopic: 'Design Systems',
    streak: 12,
    isOnline: true,
    avatar: 'https://i.pravatar.cc/150?u=sarah',
  },
  {
    id: '2',
    name: 'Marcus Johnson',
    role: 'Software Dev',
    focusTopic: 'Deep Coding',
    streak: 45,
    isOnline: true,
    avatar: 'https://i.pravatar.cc/150?u=marcus',
  },
  {
    id: '3',
    name: 'Aisha Patel',
    role: 'Technical Writer',
    focusTopic: 'Documentation',
    streak: 8,
    isOnline: false,
    avatar: 'https://i.pravatar.cc/150?u=aisha',
  },
  {
    id: '4',
    name: 'David Kim',
    role: 'Data Scientist',
    focusTopic: 'ML Research',
    streak: 23,
    isOnline: true,
    avatar: 'https://i.pravatar.cc/150?u=david',
  },
  {
    id: '5',
    name: 'Elena Rodriguez',
    role: 'Marketing Lead',
    focusTopic: 'Content Strategy',
    streak: 15,
    isOnline: false,
    avatar: 'https://i.pravatar.cc/150?u=elena',
  },
  {
    id: '6',
    name: 'James Wilson',
    role: 'Architect',
    focusTopic: '3D Modeling',
    streak: 31,
    isOnline: true,
    avatar: 'https://i.pravatar.cc/150?u=james',
  },
  {
    id: '7',
    name: 'Priya Gupta',
    role: 'Consultant',
    focusTopic: 'Client Reports',
    streak: 5,
    isOnline: false,
    avatar: 'https://i.pravatar.cc/150?u=priya',
  },
  {
    id: '8',
    name: 'Tom Anderson',
    role: 'Game Developer',
    focusTopic: 'Unity Programming',
    streak: 19,
    isOnline: true,
    avatar: 'https://i.pravatar.cc/150?u=tom',
  },
];

export const DEMO_STAKES: Stake[] = [
  {
    id: '1',
    amount: 0.5,
    goal: 'Complete React Native Course',
    deadline: '2024-02-15',
    status: 'active',
    createdAt: '2024-01-15',
  },
  {
    id: '2',
    amount: 1.2,
    goal: 'Client Project Delivery',
    deadline: '2024-02-10',
    status: 'active',
    createdAt: '2024-01-20',
  },
  {
    id: '3',
    amount: 0.8,
    goal: 'Daily Writing Habit',
    deadline: '2024-02-28',
    status: 'active',
    createdAt: '2024-01-01',
  },
  {
    id: '4',
    amount: 2.0,
    goal: 'App Launch Prep',
    deadline: '2024-02-12',
    status: 'active',
    createdAt: '2024-01-10',
  },
  {
    id: '5',
    amount: 0.3,
    goal: 'Morning Meditation',
    deadline: '2024-03-01',
    status: 'active',
    createdAt: '2024-01-01',
  },
  {
    id: '6',
    amount: 1.5,
    goal: 'Bug Fix Sprint',
    deadline: '2024-02-08',
    status: 'active',
    createdAt: '2024-01-25',
  },
  {
    id: '7',
    amount: 0.9,
    goal: 'Documentation Completion',
    deadline: '2024-02-18',
    status: 'active',
    createdAt: '2024-01-12',
  },
  {
    id: '8',
    amount: 0.4,
    goal: 'Code Review Backlog',
    deadline: '2024-02-11',
    status: 'active',
    createdAt: '2024-01-22',
  },
];

export const INITIAL_SESSIONS: FocusSession[] = [
  {
    id: '1',
    duration: 25,
    completed: true,
    date: '2024-02-01',
  },
  {
    id: '2',
    duration: 50,
    completed: true,
    date: '2024-02-01',
  },
];