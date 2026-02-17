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
import { Stake, User } from '../types';
import { getStakes, createStake, updateStake, getCurrentUser, updateUser } from '../utils/storage';
import { theme } from '../constants/theme';

export default function StakingScreen() {
  const [stakes, setStakes] = useState<Stake[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [duration, setDuration] = useState('7');
  const [goal, setGoal] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [stakesData, currentUser] = await Promise.all([
        getStakes(),
        getCurrentUser(),
      ]);
      setStakes(stakesData);
      setUser(currentUser);
    } catch (error) {
      Alert.alert('Error', 'Failed to load staking data');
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

  const handleCreateStake = async () => {
    if (!amount || !goal || !user) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    
    const solAmount = parseFloat(amount);
    if (isNaN(solAmount) || solAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    
    if (solAmount > user.solBalance) {
      Alert.alert('Error', 'Insufficient SOL balance');
      return;
    }

    try {
      const days = parseInt(duration) || 7;
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + days);
      
      await createStake({
        userId: user.id,
        amount: solAmount,
        duration: days,
        goal,
        status: 'active',
        startDate: new Date().toISOString(),
        endDate: endDate.toISOString(),
      });
      
      await updateUser({ ...user, solBalance: user.solBalance - solAmount });
      
      setAmount('');
      setGoal('');
      setShowForm(false);
      Alert.alert('Success', 'Staking commitment created!');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to create stake');
    }
  };

  const handleCompleteStake = async (stake: Stake) => {
    Alert.alert(
      'Complete Commitment',
      `Did you complete: "${stake.goal}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Complete',
          onPress: async () => {
            await updateStake({ ...stake, status: 'completed' });
            if (user) {
              await updateUser({ ...user, solBalance: user.solBalance + stake.amount });
            }
            Alert.alert('Success', `Earned back ${stake.amount} SOL!`);
            loadData();
          },
        },
        {
          text: 'Forfeit',
          style: 'destructive',
          onPress: async () => {
            await updateStake({ ...stake, status: 'forfeited' });
            Alert.alert('Stake Forfeited', 'Better luck next time!');
            loadData();
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return theme.colors.accent;
      case 'completed': return theme.colors.success;
      case 'forfeited': return theme.colors.error;
      default: return theme.colors.muted;
    }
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
      <Animated.View entering={FadeInUp.delay(100)} style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available to Stake</Text>
        <Text style={styles.balanceAmount}>{user?.solBalance || 0} SOL</Text>
        <Text style={styles.balanceSubtext}>Staking keeps you accountable</Text>
      </Animated.View>

      <TouchableOpacity 
        style={styles.createButton}
        onPress={() => setShowForm(!showForm)}
      >
        <Text style={styles.createButtonText}>
          {showForm ? 'Cancel' : 'New Staking Commitment'}
        </Text>
        <Ionicons name={showForm ? 'close' : 'add'} size={24} color="#fff" />
      </TouchableOpacity>

      {showForm && (
        <Animated.View entering={FadeInUp} style={styles.formCard}>
          <Text style={styles.formTitle}>Create Accountability Contract</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Amount (SOL)</Text>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.5"
              placeholderTextColor={theme.colors.muted}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Duration (Days)</Text>
            <View style={styles.durationButtons}>
              {['7', '14', '30'].map(d => (
                <TouchableOpacity
                  key={d}
                  style={[styles.durationButton, duration === d && styles.durationButtonActive]}
                  onPress={() => setDuration(d)}
                >
                  <Text style={[styles.durationText, duration === d && styles.durationTextActive]}>
                    {d} Days
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Your Goal</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={goal}
              onChangeText={setGoal}
              placeholder="e.g., Complete MVP and deploy to production"
              placeholderTextColor={theme.colors.muted}
              multiline
              numberOfLines={3}
            />
          </View>

          <TouchableOpacity style={styles.submitButton} onPress={handleCreateStake}>
            <Text style={styles.submitButtonText}>Stake SOL & Commit</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      <Text style={styles.sectionTitle}>Active Commitments</Text>
      
      {stakes.filter(s => s.status === 'active').length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="shield-outline" size={48} color={theme.colors.muted} />
          <Text style={styles.emptyTitle}>No active stakes</Text>
          <Text style={styles.emptyText}>Stake SOL to commit to your goals</Text>
        </View>
      ) : (
        stakes.filter(s => s.status === 'active').map((stake, index) => (
          <Animated.View 
            key={stake.id} 
            entering={FadeInUp.delay(index * 100)}
            style={styles.stakeCard}
          >
            <View style={styles.stakeHeader}>
              <Text style={styles.stakeAmount}>{stake.amount} SOL</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(stake.status) }]}>
                <Text style={styles.statusText}>ACTIVE</Text>
              </View>
            </View>
            <Text style={styles.stakeGoal}>{stake.goal}</Text>
            <View style={styles.stakeFooter}>
              <Text style={styles.stakeDuration}>{stake.duration} days</Text>
              <TouchableOpacity 
                style={styles.completeButton}
                onPress={() => handleCompleteStake(stake)}
              >
                <Text style={styles.completeButtonText}>Complete</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        ))
      )}

      <Text style={styles.sectionTitle}>History</Text>
      
      {stakes.filter(s => s.status !== 'active').length === 0 ? (
        <Text style={styles.historyEmpty}>No completed stakes yet</Text>
      ) : (
        stakes.filter(s => s.status !== 'active').map(stake => (
          <View key={stake.id} style={[styles.stakeCard, styles.historyCard]}>
            <View style={styles.stakeHeader}>
              <Text style={styles.stakeAmount}>{stake.amount} SOL</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(stake.status) }]}>
                <Text style={styles.statusText}>{stake.status.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={styles.stakeGoal}>{stake.goal}</Text>
          </View>
        ))
      )}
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
  balanceCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  balanceLabel: {
    ...theme.typography.label,
    color: theme.colors.muted,
    marginBottom: theme.spacing.xs,
  },
  balanceAmount: {
    ...theme.typography.hero,
    color: theme.colors.text,
  },
  balanceSubtext: {
    ...theme.typography.caption,
    color: theme.colors.muted,
    marginTop: theme.spacing.xs,
  },
  createButton: {
    backgroundColor: theme.colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  createButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  formCard: {
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  formTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  inputGroup: {
    marginBottom: theme.spacing.md,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    ...theme.typography.body,
    color: theme.colors.text,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  durationButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  durationButton: {
    flex: 1,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  durationButtonActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  durationText: {
    ...theme.typography.body,
    fontWeight: '600',
  },
  durationTextActive: {
    color: '#ffffff',
  },
  submitButton: {
    backgroundColor: theme.colors.accent,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
  },
  submitButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  sectionTitle: {
    ...theme.typography.h2,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.md,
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
  },
  stakeCard: {
    backgroundColor: theme.colors.background,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  historyCard: {
    opacity: 0.7,
  },
  stakeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  stakeAmount: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  statusText: {
    color: '#ffffff',
    ...theme.typography.label,
    fontSize: 10,
  },
  stakeGoal: {
    ...theme.typography.body,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  stakeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stakeDuration: {
    ...theme.typography.caption,
    color: theme.colors.muted,
  },
  completeButton: {
    backgroundColor: theme.colors.success,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  completeButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  historyEmpty: {
    ...theme.typography.body,
    color: theme.colors.muted,
    fontStyle: 'italic',
    marginBottom: theme.spacing.lg,
  },
});