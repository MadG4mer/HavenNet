import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import MapViewDirections from 'react-native-maps-directions';
import * as Location from 'expo-location';

import ApiService from '@/services/api';
import SocketService from '@/services/socket';
import { useAuth } from '@/contexts/AuthContext';

// Access the key from environment variables
const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

interface UserLocation {
  userId: string;
  name: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  isRequester: boolean;
}

export default function MapScreen() {
  const { id: requestId } = useLocalSearchParams();
  const { user } = useAuth();
  const [requester, setRequester] = useState<UserLocation | null>(null);
  const [acceptor, setAcceptor] = useState<UserLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [initialRegion, setInitialRegion] = useState<Region | undefined>(undefined);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (!requestId || typeof requestId !== 'string') {
      setError('Invalid request ID.');
      setLoading(false);
      return;
    }

    fetchInitialLocations(requestId);
    setupLocationTracking(requestId);

    return () => {
      // Clean up listeners and leave the room
      SocketService.off('locationUpdate');
      SocketService.emit('leaveRequestRoom', { requestId });
    };
  }, [requestId]);

  const fetchInitialLocations = async (reqId: string) => {
    try {
      const response = await ApiService.getRequest(reqId);
      const request = response.data.request;

      const requesterData = {
        userId: request.requester._id,
        name: request.requester.name,
        coordinates: {
          latitude: request.location.coordinates[1],
          longitude: request.location.coordinates[0],
        },
        isRequester: true,
      };
      setRequester(requesterData);

      // Find the current user in the acceptedBy array to get their initial location
      const acceptorInfo = request.acceptedBy.find((a: any) => a.user._id === user?._id);
      if (acceptorInfo && acceptorInfo.user.location) {
        const acceptorData = {
          userId: acceptorInfo.user._id,
          name: acceptorInfo.user.name,
          coordinates: {
            latitude: acceptorInfo.user.location.coordinates[1],
            longitude: acceptorInfo.user.location.coordinates[0],
          },
          isRequester: false,
        };
        setAcceptor(acceptorData);
      } else {
        // Fallback to current location if not found
        const location = await Location.getCurrentPositionAsync({});
        setAcceptor({
          userId: user!._id,
          name: user!.name,
          coordinates: location.coords,
          isRequester: false,
        });
      }

      // Set the initial region for the map to focus on
      setInitialRegion({
        latitude: requesterData.coordinates.latitude,
        longitude: requesterData.coordinates.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      });
    } catch (err) {
      setError('Failed to load location data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const setupLocationTracking = (reqId: string) => {
    // Join the room for this specific request
    SocketService.emit('joinRequestRoom', { requestId: reqId });

    // Listen for updates from the other user
    SocketService.on('locationUpdate', (data: { userId: string; location: { latitude: number; longitude: number; }; }) => {
      if (data.userId === requester?.userId) {
        setRequester(prev => prev ? { ...prev, coordinates: data.location } : null);
      } else if (data.userId === acceptor?.userId) {
        setAcceptor(prev => prev ? { ...prev, coordinates: data.location } : null);
      }
    });

    // Start sending our own location
    const interval = setInterval(async () => {
      const location = await Location.getCurrentPositionAsync({});
      SocketService.emit('updateLocation', {
        requestId: reqId,
        userId: user?._id,
        location: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        },
      });
    }, 5000); // Send update every 5 seconds

    return () => clearInterval(interval);
  };

  useEffect(() => {
    if (requester && acceptor && mapRef.current) {
      mapRef.current.fitToCoordinates([requester.coordinates, acceptor.coordinates], {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  }, [requester, acceptor]);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#667eea" /></View>;
  }

  if (error) {
    return <View style={styles.center}><Text style={styles.errorText}>{error}</Text></View>;
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        loadingEnabled
      >
        {requester && (
          <Marker coordinate={requester.coordinates} title={requester.name}>
            <Ionicons name="location" size={32} color="#FF3B30" />
          </Marker>
        )}
        {acceptor && (
          <Marker coordinate={acceptor.coordinates} title={acceptor.name}>
            <Ionicons name="navigate-circle" size={32} color="#007AFF" />
          </Marker>
        )}
        {requester && acceptor && (
          <MapViewDirections
            origin={acceptor.coordinates}
            destination={requester.coordinates}
            apikey={GOOGLE_MAPS_API_KEY!}
            strokeWidth={4}
            strokeColor="#667eea"
          />
        )}
      </MapView>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="black" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: 'red',
    fontSize: 16,
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
});