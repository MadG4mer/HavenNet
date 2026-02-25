import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import ApiService from '@/services/api';
import SocketService from '@/services/socket';
import { COLORS, GRADIENTS, METRICS, TYPOGRAPHY } from '@/constants/Theme';
import { GlassSurface } from '@/components/ui/GlassSurface';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

interface Request {
  id: string;
  title: string;
  description: string;
  type: 'emergency' | 'help' | 'social';
  distance: number;
  timeAgo: string;
  userAge: number;
  userGender: 'male' | 'female' | 'other';
  acceptedBy: number;
  maxAcceptors: number;
  status: 'active' | 'accepted' | 'completed';
}

export default function HomeScreen() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && !location) {
      getLocationAsync();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (location && isAuthenticated && requests.length === 0) {
      loadNearbyRequests();
    }
  }, [location, isAuthenticated]);

  useEffect(() => {
    if (user && location) {
      SocketService.on('newNearbyRequest', (requestData: any) => {
        const distance = calculateDistance(location, {
          coordinates: [requestData.longitude, requestData.latitude]
        });

        if (distance <= (user.settings?.searchRadius || 5)) {
          const transformedRequest: Request = {
            id: requestData.id,
            title: requestData.title,
            description: requestData.description,
            type: requestData.type,
            distance: distance,
            timeAgo: 'Just now',
            userAge: requestData.requester.age,
            userGender: requestData.requester.gender,
            acceptedBy: requestData.acceptedCount || 0,
            maxAcceptors: requestData.maxAcceptors,
            status: 'active',
          };
          setRequests(prev => [transformedRequest, ...prev]);
        }
      });

      SocketService.on('requestStatusUpdate', (data: any) => {
        setRequests(prev =>
          prev.map(req =>
            req.id === data.requestId
              ? { ...req, status: data.status, acceptedBy: data.acceptedCount || req.acceptedBy }
              : req
          )
        );
      });

      return () => {
        SocketService.off('newNearbyRequest');
        SocketService.off('requestStatusUpdate');
      };
    }
  }, [user, location]);

  const getLocationAsync = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required.');
        return;
      }
      const locationResult = await Location.getCurrentPositionAsync({});
      setLocation(locationResult);
      await ApiService.updateUserLocation({
        coordinates: [locationResult.coords.longitude, locationResult.coords.latitude],
        address: 'Current Location'
      });
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const loadNearbyRequests = async () => {
    if (!location) return;
    try {
      setIsLoading(true);
      const response = await ApiService.getNearbyRequests({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        radius: 5
      });
      if (response?.status === 'success' && response?.data?.requests) {
        const transformedRequests = response.data.requests.map((req: any) => ({
          id: req._id,
          title: req.title,
          description: req.description,
          type: req.type,
          distance: calculateDistance(location, req.location),
          timeAgo: req.timeAgo,
          userAge: req.requester.age,
          userGender: req.requester.gender,
          acceptedBy: req.acceptedCount,
          maxAcceptors: req.maxAcceptors,
          status: req.status,
        }));
        setRequests(transformedRequests);
      }
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDistance = (userLocation: Location.LocationObject | null, requestLocation: any) => {
    if (!userLocation || !requestLocation.coordinates) return 0;
    const R = 6371;
    const dLat = (requestLocation.coordinates[1] - userLocation.coords.latitude) * Math.PI / 180;
    const dLon = (requestLocation.coordinates[0] - userLocation.coords.longitude) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(userLocation.coords.latitude * Math.PI / 180) * Math.cos(requestLocation.coordinates[1] * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round((R * c) * 10) / 10;
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    loadNearbyRequests().finally(() => setRefreshing(false));
  }, [location]);

  const handleAcceptRequest = async (requestId: string) => {
    const request = requests.find(r => r.id === requestId);
    if (request?.status === 'accepted') return;

    Alert.alert(
      'Accept Request',
      'Share location and help?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            try {
              const response = await ApiService.acceptRequest(requestId, 'I can help!');
              if (response.status === 'success') {
                setRequests(prev =>
                  prev.map(req =>
                    req.id === requestId
                      ? { ...req, acceptedBy: req.acceptedBy + 1, status: 'accepted' as const }
                      : req
                  )
                );
                SocketService.updateRequestStatus({
                  requestId,
                  status: 'accepted',
                  userId: user?._id
                });
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to accept.');
            }
          },
        },
      ]
    );
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'emergency': return COLORS.error;
      case 'help': return COLORS.warning;
      case 'social': return COLORS.success;
      default: return COLORS.brightBlue;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'emergency': return 'warning';
      case 'help': return 'hand-left';
      case 'social': return 'people';
      default: return 'help-circle';
    }
  };

  const renderRequestCard = ({ item: request, index }: { item: Request, index: number }) => (
    <Animated.View
      entering={FadeInDown.delay(index * 100).springify()}
      layout={Layout.springify()}
      style={styles.cardContainer}
    >
      <GlassSurface style={styles.requestCard} intensity={25}>
        <View style={styles.cardContent}>
          <View style={styles.requestHeader}>
            <View style={[styles.tag, { backgroundColor: getTypeColor(request.type) + '20', borderColor: getTypeColor(request.type) }]}>
              <Ionicons
                name={getTypeIcon(request.type) as any}
                size={14}
                color={getTypeColor(request.type)}
              />
              <Text style={[styles.tagText, { color: getTypeColor(request.type) }]}>
                {request.type.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.timeAgo}>{request.timeAgo}</Text>
          </View>

          <Text style={styles.requestTitle}>{request.title}</Text>
          <Text style={styles.requestDescription} numberOfLines={2}>{request.description}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{request.distance}km</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="person-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{request.userAge}, {request.userGender}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="people-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{request.acceptedBy}/{request.maxAcceptors}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.acceptButton,
              { backgroundColor: request.status === 'accepted' ? COLORS.success : COLORS.brightBlue }
            ]}
            onPress={() => handleAcceptRequest(request.id)}
            disabled={request.status === 'accepted'}
          >
            <Text style={styles.acceptButtonText}>
              {request.status === 'accepted' ? 'Accepted' : 'Accept Request'}
            </Text>
          </TouchableOpacity>
        </View>
      </GlassSurface>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[COLORS.deepBackground, '#1a0b2e']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Background Orbs */}
      <View style={styles.orb1} />
      <View style={styles.orb2} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Nearby Requests</Text>
          <View style={styles.locationBadge}>
            <Ionicons name="location" size={12} color={COLORS.electricCyan} />
            <Text style={styles.locationText}>{location ? 'Active' : 'Searching...'}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.iconButton} onPress={getLocationAsync}>
          <Ionicons name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={requests}
        renderItem={renderRequestCard}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.electricCyan}
            colors={[COLORS.electricCyan]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="planet-outline" size={64} color={COLORS.textTertiary} />
            <Text style={styles.emptyText}>No requests nearby</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.deepBackground,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    ...TYPOGRAPHY.h1,
    fontSize: 28,
    color: '#fff',
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    backgroundColor: 'rgba(0, 240, 255, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  locationText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.electricCyan,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  list: {
    padding: 20,
    paddingTop: 0,
    paddingBottom: 110,
  },
  cardContainer: {
    marginBottom: 16,
  },
  requestCard: {
    borderRadius: METRICS.radius.m,
    overflow: 'hidden',
  },
  cardContent: {
    padding: 0, // GlassSurface has padding, but we might want custom
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  timeAgo: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
  },
  requestTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 18,
    color: '#fff',
    marginBottom: 4,
  },
  requestDescription: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 12,
    borderRadius: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  acceptButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  acceptButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 100,
    opacity: 0.5,
  },
  emptyText: {
    marginTop: 16,
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  orb1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: COLORS.neonViolet,
    opacity: 0.08,
    top: 100,
    right: -150,
  },
  orb2: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: COLORS.electricCyan,
    opacity: 0.05,
    bottom: 200,
    left: -100,
  }
});