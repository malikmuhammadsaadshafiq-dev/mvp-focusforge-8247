import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { RootStackParamList, User, Session, Match } from '../types';
import { getCurrentUser, getSessions, getMatches, updateUser } from '../utils/storage';
import { theme } from '../constants/theme';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [user, setUser] = useState<User | null>(null);
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [currentUser, sessions, matchData] = await Promise.all([
        getCurrentUser(),
        getSessions(),
        getMatches(),
      ]);
      setUser(currentUser);
      setActiveSession(sessions.find(s => s.status === 'active') || null);
      setMatches(matchData.filter(m => m.status === 'accepted').slice(0, 3));
    } catch (error) {
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleJoinSession = () => {
    if (activeSession) {
      navigation.navigate('Session', { sessionId: activeSession.id });
    }
  };

  const handleStartSolo = async () => {
    if (!user) return;
    const newSession = {
      participantIds: [user.id],
      startTime: new Date().toISOString(),
      duration: 25,
      status: 'active' as const,
      focusType: 'Solo Deep Work',
      pomodoroData: {
        workDuration: 25 * 60,
        breakDuration: 5 * 60,
        currentPhase: 'work' as const,
        timeRemaining: 25 * 60,
        isRunning: false,
      },
    };
    navigation.navigate('Session', { sessionId: 'new' });
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#000" />}
    >
      <Animated.View entering={FadeInUp.delay(100)} style={styles.header}>
        <Text style={styles.greeting}>Good morning,</Text>
        <Text style={styles.name}>{user?.name || 'Focus Warrior'}</Text>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(200)} style={styles.streakCard}>
        <View style={styles.streakContent}>
          <Ionicons name="flame" size={32} color="#000" />
          <View style={styles.streakText}>
            <Text style={styles.streakNumber}>{user?.streak || 0}</Text>
            <Text style={styles.streakLabel}>Day Streak</Text>
          </View>
        </View>
        <Text style={styles.streakSubtext}>
          {user?.streak && user.streak > 5 ? '🔥 You are on fire!' : 'Keep the momentum going!'}
        </Text>
      </Animated.View>

      {activeSession ? (
        <AnimatedTouchable
          entering={FadeInUp.delay(300)}
          style={styles.activeSessionCard}
          onPress={handleJoinSession}
        >
          <View style={styles.sessionHeader}>
            <Text style={styles.sessionTitle}>Active Session</Text>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
          <Text style={styles.sessionType}>{activeSession.focusType}</Text>
          <Text style={styles.sessionParticipants}>
            with {activeSession.participants?.map(p => p.name).join(', ')}
          </Text>
          <TouchableOpacity style={styles.joinButton} onPress={handleJoinSession}>
            <Text style={styles.joinButtonText}>Rejoin Session</Text>
          </TouchableOpacity>
        </AnimatedTouchable>
      ) : (
        <Animated.View entering={FadeInUp.delay(300)} style={styles.emptyState}>
          <Ionicons name="cafe-outline" size={48} color="#666" />
          <Text style={styles.emptyTitle}>No active session</Text>
          <Text style={styles.emptyText}>Start a focus session or find a partner</Text>
          <TouchableOpacity style={styles.startButton} onPress={handleStartSolo}>
            <Text style={styles.startButtonText}>Start Solo Session</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      <Animated.View entering={FadeInUp.delay(400)} style={styles.section}>
        <Text style={styles.sectionTitle}>Your Focus Partners</Text>
        {matches.length === 0 ? (
          <View style={styles.matchesEmpty}>
            <Text style={styles.matchesEmptyText}>No matches yet</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Match')}>
              <Text style={styles.linkText}>Find a partner →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          matches.map((match, index) => (
            <View key={match.id} style={styles.matchCard}>
              <View style={styles.matchInfo}>
                <Text style={styles.matchName}>
                  {match.recipient?.name || match.requester?.name}
                </Text>
                <Text style={styles.matchRole}>
                  {match.recipient?.role || match.requester?.role}
                </Text>
              </View>
              <View style={styles.matchTag}>
                <Text style={styles.matchTagText}>{match.focusType}</Text>
              </View>
            </View>
          ))
        )}
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(500)} style={styles.statsSection}>
        <Text style={styles.sectionTitle}>Your Stats</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{user?.totalHours || 0}</Text>
            <Text style={styles.statLabel}>Total Hours</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{user?.solBalance || 0} SOL</Text>
            <Text style={styles.statLabel}>Staked</Text>
          </View>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  header: {
    marginBottom: theme.spacing.lg,
  },
  greeting: {
    ...theme.typography.body,
    color: theme.colors.muted,
    marginBottom: theme.spacing.xs,
  },
  name: {
    ...theme.typography.hero,
    color: theme.colors.text,
  },
  streakCard: {
    backgroundColor: theme.colors.background,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  streakContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  streakText: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing.sm,
  },
  streakNumber: {
    ...theme.typography.hero,
    color: theme.colors.text,
  },
  streakLabel: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  streakSubtext: {
    ...theme.typography.caption,
    color: theme.colors.muted,
    marginTop: theme.spacing.sm,
  },
  activeSessionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  sessionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#dc2626',
  },
  liveText: {
    ...theme.typography.label,
    color: '#dc2626',
    fontSize: 10,
  },
  sessionType: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  sessionParticipants: {
    ...theme.typography.caption,
    color: theme.colors.muted,
    marginTop: theme.spacing.xs,
  },
  joinButton: {
    backgroundColor: theme.colors.accent,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    marginTop: theme.spacing.md,
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: theme.spacing.xl,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.muted,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
  },
  startButton: {
    backgroundColor: theme.colors.accent,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  startButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.h2,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  matchesEmpty: {
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  matchesEmptyText: {
    ...theme.typography.body,
    color: theme.colors.muted,
    marginBottom: theme.spacing.sm,
  },
  linkText: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  matchCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
  },
  matchInfo: {
    flex: 1,
  },
  matchName: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  matchRole: {
    ...theme.typography.caption,
    color: theme.colors.muted,
  },
  matchTag: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  matchTagText: {
    ...theme.typography.caption,
    fontWeight: '600',
  },
  statsSection: {
    marginBottom: theme.spacing.xl,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statNumber: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  statLabel: {
    ...theme.typography.caption,
    color: theme.colors.muted,
    marginTop: theme.spacing.xs,
  },
});