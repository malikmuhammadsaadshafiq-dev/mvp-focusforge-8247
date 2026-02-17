import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Session, SharedFile, User } from '../types';
import { getSessions, updateSession, createSession, getCurrentUser, saveFile, getFiles } from '../utils/storage';
import { theme } from '../constants/theme';

const WORK_DURATION = 25 * 60;
const BREAK_DURATION = 5 * 60;

export default function SessionScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { sessionId } = route.params as { sessionId: string };
  
  const [session, setSession] = useState<Session | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(WORK_DURATION);
  const [isRunning, setIsRunning] = useState(false);
  const [isWorkPhase, setIsWorkPhase] = useState(true);
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [participants, setParticipants] = useState<User[]>([]);
  
  const progress = useSharedValue(1);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const loadSession = useCallback(async () => {
    try {
      if (sessionId === 'new') {
        const currentUser = await getCurrentUser();
        const newSession = await createSession({
          participantIds: [currentUser!.id],
          startTime: new Date().toISOString(),
          duration: 25,
          status: 'active',
          focusType: 'Solo Deep Work',
          pomodoroData: {
            workDuration: WORK_DURATION,
            breakDuration: BREAK_DURATION,
            currentPhase: 'work',
            timeRemaining: WORK_DURATION,
            isRunning: false,
          },
        });
        setSession(newSession);
        setParticipants([currentUser!]);
      } else {
        const sessions = await getSessions();
        const found = sessions.find(s => s.id === sessionId);
        if (found) {
          setSession(found);
          setTimeRemaining(found.pomodoroData.timeRemaining);
          setIsRunning(found.pomodoroData.isRunning);
          setIsWorkPhase(found.pomodoroData.currentPhase === 'work');
          setParticipants(found.participants || []);
          const sessionFiles = await getFiles(found.id);
          setFiles(sessionFiles);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load session');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadSession();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loadSession]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handlePhaseComplete();
            return isWorkPhase ? BREAK_DURATION : WORK_DURATION;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isWorkPhase]);

  useEffect(() => {
    const total = isWorkPhase ? WORK_DURATION : BREAK_DURATION;
    progress.value = withTiming(timeRemaining / total, { duration: 1000 });
  }, [timeRemaining, isWorkPhase]);

  const handlePhaseComplete = async () => {
    setIsRunning(false);
    const nextPhase = !isWorkPhase;
    setIsWorkPhase(nextPhase);
    const newTime = nextPhase ? WORK_DURATION : BREAK_DURATION;
    setTimeRemaining(newTime);
    
    if (session) {
      await updateSession({
        ...session,
        pomodoroData: {
          ...session.pomodoroData,
          currentPhase: nextPhase ? 'work' : 'break',
          timeRemaining: newTime,
          isRunning: false,
        },
      });
    }
    
    Alert.alert(
      isWorkPhase ? 'Work Complete!' : 'Break Over!',
      isWorkPhase ? 'Time for a 5 minute break.' : 'Ready to focus again?'
    );
  };

  const toggleTimer = async () => {
    if (!session) return;
    const newIsRunning = !isRunning;
    setIsRunning(newIsRunning);
    await updateSession({
      ...session,
      pomodoroData: {
        ...session.pomodoroData,
        isRunning: newIsRunning,
        timeRemaining,
      },
    });
  };

  const handleEndSession = async () => {
    Alert.alert(
      'End Session',
      'Are you sure you want to end this focus session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End',
          style: 'destructive',
          onPress: async () => {
            if (session) {
              await updateSession({ ...session, status: 'completed' });
              navigation.goBack();
            }
          },
        },
      ]
    );
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/plain', 'application/json', 'text/csv', 'text/markdown', 'image/*'],
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) return;
      
      const file = result.assets[0];
      const currentUser = await getCurrentUser();
      
      let content: string | undefined;
      if (file.mimeType?.startsWith('text/') || file.name.endsWith('.json') || file.name.endsWith('.csv')) {
        try {
          content = await FileSystem.readAsStringAsync(file.uri);
        } catch (e) {
          console.log('Could not read file content');
        }
      }
      
      const newFile: SharedFile = {
        id: Date.now().toString(),
        sessionId: session!.id,
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'unknown',
        size: file.size || 0,
        content,
        uploadedAt: new Date().toISOString(),
        uploadedBy: currentUser!.id,
      };
      
      await saveFile(newFile);
      setFiles(prev => [...prev, newFile]);
      Alert.alert('Success', `Uploaded ${file.name}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to upload file');
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });
      
      if (result.canceled) return;
      
      const file = result.assets[0];
      const currentUser = await getCurrentUser();
      
      const newFile: SharedFile = {
        id: Date.now().toString(),
        sessionId: session!.id,
        uri: file.uri,
        name: `image_${Date.now()}.jpg`,
        type: 'image/jpeg',
        size: 0,
        uploadedAt: new Date().toISOString(),
        uploadedBy: currentUser!.id,
      };
      
      await saveFile(newFile);
      setFiles(prev => [...prev, newFile]);
      Alert.alert('Success', 'Image uploaded');
    } catch (error) {
      Alert.alert('Error', 'Failed to upload image');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.phaseIndicator}>
        <Text style={styles.phaseText}>
          {isWorkPhase ? '🔥 Deep Work' : '☕ Break Time'}
        </Text>
      </View>

      <View style={styles.timerContainer}>
        <Text style={styles.timerText}>{formatTime(timeRemaining)}</Text>
        <View style={styles.progressBar}>
          <Animated.View style={[styles.progressFill, animatedStyle]} />
        </View>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlButton} onPress={toggleTimer}>
          <Ionicons name={isRunning ? 'pause' : 'play'} size={32} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.controlButton, styles.endButton]} onPress={handleEndSession}>
          <Ionicons name="stop" size={32} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.participantsSection}>
        <Text style={styles.sectionTitle}>Focus Partners</Text>
        <View style={styles.participantsList}>
          {participants.map(p => (
            <View key={p.id} style={styles.participantChip}>
              <Text style={styles.participantName}>{p.name}</Text>
              {p.isOnline && <View style={styles.onlineDot} />}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.filesSection}>
        <Text style={styles.sectionTitle}>Accountability Files</Text>
        <View style={styles.fileActions}>
          <TouchableOpacity style={styles.fileButton} onPress={pickDocument}>
            <Ionicons name="document-attach" size={20} color="#fff" />
            <Text style={styles.fileButtonText}>Add Document</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.fileButton} onPress={pickImage}>
            <Ionicons name="image" size={20} color="#fff" />
            <Text style={styles.fileButtonText}>Add Image</Text>
          </TouchableOpacity>
        </View>
        
        {files.length === 0 ? (
          <Text style={styles.emptyFiles}>No files shared yet</Text>
        ) : (
          files.map(file => (
            <View key={file.id} style={styles.fileItem}>
              <Ionicons 
                name={file.type.startsWith('image/') ? 'image' : 'document'} 
                size={24} 
                color={theme.colors.text} 
              />
              <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                <Text style={styles.fileMeta}>
                  {file.type.split('/')[1]?.toUpperCase() || 'FILE'}
                </Text>
              </View>
              {file.content && (
                <Text style={styles.filePreview} numberOfLines={2}>
                  {file.content.substring(0, 100)}...
                </Text>
              )}
            </View>
          ))
        )}
      </View>

      <View style={styles.notesSection}>
        <Text style={styles.sectionTitle}>Session Notes</Text>
        <TextInput
          style={styles.notesInput}
          multiline
          numberOfLines={4}
          placeholder="What are you working on?"
          value={note}
          onChangeText={setNote}
          placeholderTextColor={theme.colors.muted}
        />
      </View>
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
  phaseIndicator: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  phaseText: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  timerText: {
    ...theme.typography.hero,
    fontSize: 80,
    color: theme.colors.text,
    fontVariant: ['tabular-nums'],
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: theme.colors.surface,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: theme.spacing.md,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.accent,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  controlButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  endButton: {
    backgroundColor: theme.colors.error,
  },
  participantsSection: {
    marginBottom: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  participantsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  participantChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    gap: theme.spacing.xs,
  },
  participantName: {
    ...theme.typography.body,
    fontWeight: '600',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.success,
  },
  filesSection: {
    marginBottom: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.md,
  },
  fileActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  fileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.accent,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  fileButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  emptyFiles: {
    ...theme.typography.body,
    color: theme.colors.muted,
    fontStyle: 'italic',
  },
  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.md,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    ...theme.typography.body,
    fontWeight: '600',
  },
  fileMeta: {
    ...theme.typography.caption,
    color: theme.colors.muted,
  },
  filePreview: {
    ...theme.typography.caption,
    color: theme.colors.muted,
    flex: 2,
  },
  notesSection: {
    marginBottom: theme.spacing.xl,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    ...theme.typography.body,
    minHeight: 100,
    textAlignVertical: 'top',
  },
});