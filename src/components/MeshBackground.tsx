import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width, height } = Dimensions.get('window');

export default function MeshBackground({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.container}>
      <View style={styles.baseBackground} />
      
      <LinearGradient
        colors={['rgba(124, 58, 237, 0.3)', 'transparent']}
        style={[styles.gradientBlob, { top: -100, left: -100 }]}
      />
      <LinearGradient
        colors={['rgba(6, 182, 212, 0.3)', 'transparent']}
        style={[styles.gradientBlob, { top: -100, right: -100 }]}
      />
      <LinearGradient
        colors={['rgba(244, 114, 182, 0.3)', 'transparent']}
        style={[styles.gradientBlob, { bottom: -100, right: -100 }]}
      />
      <LinearGradient
        colors={['rgba(251, 191, 36, 0.2)', 'transparent']}
        style={[styles.gradientBlob, { bottom: -100, left: -100 }]}
      />
      
      <BlurView intensity={50} style={StyleSheet.absoluteFill} tint="dark" />
      
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  baseBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0f172a',
  },
  gradientBlob: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 200,
  },
});