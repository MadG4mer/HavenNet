import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';

interface ExpoGoWarningProps {
  onDismiss?: () => void;
}

export default function ExpoGoWarning({ onDismiss }: ExpoGoWarningProps) {
  // Only show warning if running in Expo Go
  if (!Constants.appOwnership || Constants.appOwnership !== 'expo') {
    return null;
  }

  const handleLearnMore = () => {
    Alert.alert(
      'Development Build Required',
      'Push notifications and background location require a development build. Run:\n\nnpm run build:dev\n\nThen install the APK on your device.',
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.warningBox}>
        <Ionicons name="warning" size={24} color="#ff9500" style={styles.icon} />
        <View style={styles.textContainer}>
          <Text style={styles.title}>Limited Features in Expo Go</Text>
          <Text style={styles.message}>
            Push notifications and background location are not available in Expo Go.
            Use a development build for full functionality.
          </Text>
        </View>
        <TouchableOpacity onPress={handleLearnMore} style={styles.button}>
          <Text style={styles.buttonText}>Learn More</Text>
        </TouchableOpacity>
        {onDismiss && (
          <TouchableOpacity onPress={onDismiss} style={styles.closeButton}>
            <Ionicons name="close" size={20} color="#666" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  warningBox: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  icon: {
    marginRight: 12,
    marginTop: 2,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 12,
  },
  buttonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  closeButton: {
    marginLeft: 8,
    padding: 4,
  },
});