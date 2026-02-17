import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { User } from '../types';
import { getCurrentUser, updateUser, getSessions } from '../utils/storage';
import { theme } from '../constants/theme';

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    role: '',
  });

  const loadData = useCallback(async () => {
    try {
      const [currentUser, sessionData] = await Promise.all([
        getCurrentUser(),
        getSessions(),
      ]);
      setUser(currentUser);
      if (currentUser) {
        setFormData({
          name: currentUser.name,
          bio: currentUser.bio,
          role: currentUser.role,
        });
      }
      setSessions(sessionData.filter(s => s.status === 'completed').slice(0, 5));
    } catch (error) {
      Alert.alert('Error', 'Failed to load profile');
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

  const handleSave = async () => {
    if (!user) return;
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }
    
    try {
      const updated = { ...user, ...formData };
      await updateUser(updated);
      setUser(updated);
      setEditing(false);
      Alert.alert('Success', 'Profile updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => {} },
    ]);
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
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name.charAt(0) || '?'}</Text>
        </View>
        <View style={styles.headerInfo}>
          {editing ? (
            <TextInput
              style={styles.nameInput}
              value={formData.name}
              onChangeText={text => setFormData({ ...formData, name: text })}
              placeholder="Your name"
            />
          ) : (
            <Text style={styles.name}>{user?.name}</Text>
          )}
          {editing ? (
            <TextInput
              style={styles.roleInput}
              value={formData.role}
              onChangeText={text => setFormData({ ...formData, role: text })}
              placeholder="Your role"
            />
          ) : (
            <Text style={styles.role}>{user?.role}</Text>
          )}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(200)} style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user?.streak || 0}</Text>
          <Text style={styles.statLabel}>Day Streak</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user?.totalHours || 0}</Text>
          <Text style={styles.statLabel}>Hours Focused</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user?.solBalance || 0}</Text>
          <Text style={styles.statLabel}>SOL Balance</Text>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(300)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>About</Text>
          <TouchableOpacity onPress={() => editing ? handleSave() : setEditing(true)}>
            <Text style={styles.editButton}>{editing ? 'Save' : 'Edit'}</Text>
          </TouchableOpacity>
        </View>
        {editing ? (
          <TextInput
            style={styles.bioInput}
            value={formData.bio}
            onChangeText={text => setFormData({ ...formData, bio: text })}
            multiline
            numberOfLines={4}
            placeholder="Tell others about yourself..."
          />
        ) : (
          <Text style={styles.bio}>{user?.bio || 'No bio yet'}</Text>
        )}
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(400)} style={styles.section}>
        <Text style={styles.sectionTitle}>Focus Areas</Text>
        <View style={styles.tagsContainer}>
          {user?.focusAreas.map(area => (
            <View key={area} style={styles.tag}>
              <Text style={styles.tagText}>{area}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(500)} style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Sessions</Text>
        {sessions.length === 0 ? (
          <Text style={styles.emptyText}>No completed sessions yet</Text>
        ) : (
          sessions.map(session => (
            <View key={session.id} style={styles.sessionItem}>
              <View style={styles.sessionInfo}>
                <Text style={styles.sessionType}>{session.focusType}</Text>
                <Text style={styles.sessionDate}>
                  {new Date(session.startTime).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.sessionDuration}>{session.duration} min</Text>
            </View>
          ))
        )}
      </Animated.View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '700',
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  nameInput: {
    ...theme.typography.h2,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  role: {
    ...theme.typography.body,
    color: theme.colors.muted,
  },
  roleInput: {
    ...theme.typography.body,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  statLabel: {
    ...theme.typography.caption,
    color: theme.colors.muted,
    marginTop: theme.spacing.xs,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.colors.border,
  },
  section: {
    marginBottom: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  editButton: {
    ...theme.typography.body,
    color: theme.colors.accent,
    fontWeight: '600',
  },
  bio: {
    ...theme.typography.body,
    color: theme.colors.text,
    lineHeight: 24,
  },
  bioInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    ...theme.typography.body,
    textAlignVertical: 'top',
    minHeight: 100,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  tag: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tagText: {
    ...theme.typography.body,
    fontWeight: '600',
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.muted,
    fontStyle: 'italic',
  },
  sessionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionType: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  sessionDate: {
    ...theme.typography.caption,
    color: theme.colors.muted,
    marginTop: theme.spacing.xs,
  },
  sessionDuration: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  logoutButton: {
    marginTop: theme.spacing.xl,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.error,
  },
  logoutText: {
    color: theme.colors.error,
    fontWeight: '600',
    fontSize: 16,
  },
});