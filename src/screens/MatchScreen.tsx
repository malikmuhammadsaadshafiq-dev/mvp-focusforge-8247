import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { User, Match } from '../types';
import { getUsers, getCurrentUser, createMatch, getMatches, updateMatch } from '../utils/storage';
import { theme } from '../constants/theme';

const FILTER_OPTIONS = ['All', 'Coding', 'Design', 'Writing', 'Marketing', 'Data'];

export default function MatchScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [allUsers, currUser, existingMatches] = await Promise.all([
        getUsers(),
        getCurrentUser(),
        getMatches(),
      ]);
      setUsers(allUsers.filter(u => u.id !== currUser?.id));
      setCurrentUser(currUser);
      setMatches(existingMatches);
    } catch (error) {
      Alert.alert('Error', 'Failed to load users');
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

  const handleRequestMatch = async (recipient: User) => {
    try {
      const existingMatch = matches.find(
        m => (m.requesterId === currentUser?.id && m.recipientId === recipient.id) ||
             (m.recipientId === currentUser?.id && m.requesterId === recipient.id)
      );
      
      if (existingMatch) {
        Alert.alert('Already Connected', `You already have a match with ${recipient.name}`);
        return;
      }

      await createMatch({
        requesterId: currentUser!.id,
        recipientId: recipient.id,
        status: 'pending',
        focusType: selectedFilter === 'All' ? 'General' : selectedFilter,
      });
      
      Alert.alert('Success', `Focus request sent to ${recipient.name}!`);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to send request');
    }
  };

  const handleAcceptMatch = async (match: Match) => {
    try {
      await updateMatch({ ...match, status: 'accepted' });
      Alert.alert('Success', 'Match accepted! You can now start a session together.');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to accept match');
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesFilter = selectedFilter === 'All' || user.focusAreas.includes(selectedFilter);
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.role.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const renderUser = ({ item, index }: { item: User; index: number }) => {
    const existingMatch = matches.find(
      m => (m.requesterId === currentUser?.id && m.recipientId === item.id) ||
           (m.recipientId === currentUser?.id && m.requesterId === item.id)
    );

    return (
      <Animated.View entering={FadeInUp.delay(index * 100)} style={styles.userCard}>
        <View style={styles.userHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{item.name}</Text>
            <Text style={styles.userRole}>{item.role}</Text>
            <View style={styles.focusAreas}>
              {item.focusAreas.slice(0, 2).map(area => (
                <View key={area} style={styles.focusTag}>
                  <Text style={styles.focusTagText}>{area}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={16} color="#000" />
            <Text style={styles.streakText}>{item.streak}</Text>
          </View>
        </View>
        <Text style={styles.userBio}>{item.bio}</Text>
        <View style={styles.userFooter}>
          <Text style={styles.hoursText}>{item.totalHours}h focused</Text>
          {existingMatch ? (
            existingMatch.status === 'pending' && existingMatch.recipientId === currentUser?.id ? (
              <TouchableOpacity 
                style={styles.acceptButton}
                onPress={() => handleAcceptMatch(existingMatch)}
              >
                <Text style={styles.acceptButtonText}>Accept</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>
                  {existingMatch.status === 'accepted' ? 'Matched' : 'Pending'}
                </Text>
              </View>
            )
          ) : (
            <TouchableOpacity 
              style={styles.requestButton}
              onPress={() => handleRequestMatch(item)}
            >
              <Text style={styles.requestButtonText}>Request Match</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={theme.colors.muted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or role..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={theme.colors.muted}
        />
      </View>

      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTER_OPTIONS}
          keyExtractor={item => item}
          contentContainerStyle={styles.filterContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterChip,
                selectedFilter === item && styles.filterChipActive,
              ]}
              onPress={() => setSelectedFilter(item)}
            >
              <Text style={[
                styles.filterText,
                selectedFilter === item && styles.filterTextActive,
              ]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <FlatList
        data={filteredUsers}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#000" />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={48} color={theme.colors.muted} />
            <Text style={styles.emptyTitle}>No matches found</Text>
            <Text style={styles.emptyText}>Try adjusting your filters</Text>
          </View>
        }
        renderItem={renderUser}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.text,
  },
  filterContainer: {
    marginBottom: theme.spacing.md,
  },
  filterContent: {
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  filterChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  filterChipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  filterText: {
    ...theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.text,
  },
  filterTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  userCard: {
    backgroundColor: theme.colors.background,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  userRole: {
    ...theme.typography.caption,
    color: theme.colors.muted,
  },
  focusAreas: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  focusTag: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  focusTagText: {
    ...theme.typography.caption,
    fontSize: 11,
    fontWeight: '600',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  streakText: {
    ...theme.typography.caption,
    fontWeight: '700',
  },
  userBio: {
    ...theme.typography.body,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
    lineHeight: 22,
  },
  userFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hoursText: {
    ...theme.typography.caption,
    color: theme.colors.muted,
  },
  requestButton: {
    backgroundColor: theme.colors.accent,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  requestButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  acceptButton: {
    backgroundColor: theme.colors.success,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  acceptButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  statusBadge: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  statusText: {
    ...theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.muted,
  },
  emptyState: {
    alignItems: 'center',
    padding: theme.spacing.xl,
    marginTop: theme.spacing.xxl,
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
  },
});