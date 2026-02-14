import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Alert, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

interface LocationMapProps {
  showUserLocation?: boolean;
  showOtherUsers?: boolean;
  onLocationUpdate?: (location: Location.LocationObject) => void;
}

interface UserLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  isRequester: boolean;
}

export default function LocationMap({ 
  showUserLocation = true, 
  showOtherUsers = false,
  onLocationUpdate 
}: LocationMapProps) {
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [otherUsers] = useState<UserLocation[]>([
    {
      id: '1',
      name: 'Sarah',
      latitude: 40.7589,
      longitude: -73.9851,
      isRequester: true,
    },
    {
      id: '2',
      name: 'Mike',
      latitude: 40.7614,
      longitude: -73.9776,
      isRequester: false,
    },
  ]);
  const [isTracking, setIsTracking] = useState(false);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      setUserLocation(location);
      onLocationUpdate?.(location);
    } catch (error) {
      Alert.alert('Error', 'Failed to get current location');
    }
  };

  const startLocationTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      setIsTracking(true);
      
      // In a real app, you would set up background location tracking
      const locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 10000, // Update every 10 seconds
          distanceInterval: 10, // Update every 10 meters
        },
        (location) => {
          setUserLocation(location);
          onLocationUpdate?.(location);
        }
      );

      // Return cleanup function
      return () => {
        locationSubscription.remove();
        setIsTracking(false);
      };
    } catch (error) {
      Alert.alert('Error', 'Failed to start location tracking');
      setIsTracking(false);
    }
  };

  const stopLocationTracking = () => {
    setIsTracking(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.mapPlaceholder}>
        <Ionicons name="map" size={64} color="#C7C7CC" />
        <Text style={styles.mapText}>Map View</Text>
        {userLocation && (
          <Text style={styles.locationText}>
            Your location: {userLocation.coords.latitude.toFixed(4)}, {userLocation.coords.longitude.toFixed(4)}
          </Text>
        )}
        
        {showOtherUsers && (
          <View style={styles.usersContainer}>
            <Text style={styles.usersTitle}>Nearby Users:</Text>
            {otherUsers.map(user => (
              <View key={user.id} style={styles.userItem}>
                <Ionicons 
                  name={user.isRequester ? "person-circle" : "person"} 
                  size={20} 
                  color={user.isRequester ? "#FF6B6B" : "#4ECDC4"} 
                />
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userRole}>
                  {user.isRequester ? 'Requester' : 'Helper'}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlButton} onPress={getCurrentLocation}>
          <Ionicons name="location" size={24} color="#667eea" />
          <Text style={styles.controlButtonText}>Update Location</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.controlButton, isTracking && styles.trackingButton]} 
          onPress={isTracking ? stopLocationTracking : startLocationTracking}
        >
          <Ionicons 
            name={isTracking ? "stop" : "play"} 
            size={24} 
            color={isTracking ? "#FF3B30" : "#34C759"} 
          />
          <Text style={[styles.controlButtonText, isTracking && { color: "#FF3B30" }]}>
            {isTracking ? 'Stop Tracking' : 'Start Live Tracking'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 20,
    borderRadius: 16,
  },
  mapText: {
    fontSize: 18,
    color: '#8E8E93',
    marginTop: 16,
  },
  locationText: {
    fontSize: 14,
    color: '#667eea',
    marginTop: 8,
    textAlign: 'center',
  },
  usersContainer: {
    marginTop: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    minWidth: 200,
  },
  usersTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    marginLeft: 8,
    flex: 1,
  },
  userRole: {
    fontSize: 12,
    color: '#8E8E93',
  },
  controls: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  controlButton: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  trackingButton: {
    backgroundColor: '#FFF2F2',
  },
  controlButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
    marginLeft: 8,
  },
});