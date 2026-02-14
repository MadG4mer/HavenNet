import { View, ActivityIndicator, StyleSheet } from 'react-native';

export default function Index() {
  // This component is now just a loading screen
  // Authentication logic is handled in _layout.tsx
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#667eea" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
  },
});