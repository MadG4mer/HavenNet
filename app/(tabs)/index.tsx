import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import ApiService from '@/services/api';
import SocketService from '@/services/socket';

const { width, height } = Dimensions.get('window');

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
  }, [location, isAuthenticated]); // Only load initially when we get location

  // Real-time socket listeners for new requests
  useEffect(() => {
    if (user && location) {
      // Listen for new nearby requests
      SocketService.on('newNearbyRequest', (requestData: any) => {
        console.log('New nearby request received:', requestData);

        // Check if request is within user's search radius
        const distance = calculateDistance(location, {
          coordinates: [requestData.longitude, requestData.latitude]
        });

        if (distance <= (user.settings?.searchRadius || 5)) {
          // Transform and add to local state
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

      // Listen for request status updates
      SocketService.on('requestStatusUpdate', (data: any) => {
        console.log('Request status updated:', data);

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
        Alert.alert('Permission denied', 'Location permission is required to find nearby requests');
        return;
      }

      const locationResult = await Location.getCurrentPositionAsync({});
      setLocation(locationResult);

      // Update user location in backend
      await ApiService.updateUserLocation({
        coordinates: [locationResult.coords.longitude, locationResult.coords.latitude],
        address: 'Current Location'
      });
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Failed to get your location');
    }
  };

  const loadNearbyRequests = async () => {
    if (!location) return;
    try {
      setIsLoading(true);
      const response = await ApiService.getNearbyRequests({
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      radius: 5 // km
    });
      if (response?.status === 'success' && response?.data?.requests) {
        // Transform backend data to match frontend interface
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
      Alert.alert('Error', 'Failed to load nearby requests');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDistance = (userLocation: Location.LocationObject | null, requestLocation: any) => {
    if (!userLocation || !requestLocation.coordinates) return 0;
    
    const R = 6371; // Earth's radius in km
    const dLat = (requestLocation.coordinates[1] - userLocation.coords.latitude) * Math.PI / 180;
    const dLon = (requestLocation.coordinates[0] - userLocation.coords.longitude) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(userLocation.coords.latitude * Math.PI / 180) * Math.cos(requestLocation.coordinates[1] * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round((R * c) * 10) / 10; // Round to 1 decimal place
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    loadNearbyRequests().finally(() => setRefreshing(false));
  }, [location]);

  const handleAcceptRequest = async (requestId: string) => {
    const request = requests.find(r => r.id === requestId);
    if (request?.status === 'accepted') {
      return; // Already accepted, do nothing
    }

    Alert.alert(
      'Accept Request',
      'Are you sure you want to accept this request? You will share your location with the requester.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            try {
              const response = await ApiService.acceptRequest(requestId, 'I can help with this!');
              
              if (response.status === 'success') {
                // Update local state
                setRequests(prev =>
                  prev.map(req =>
                    req.id === requestId
                      ? { ...req, acceptedBy: req.acceptedBy + 1, status: 'accepted' as const }
                      : req
                  )
                );
                
                Alert.alert('Success', 'You have accepted the request!');
                
                // Emit socket event for real-time updates
                SocketService.updateRequestStatus({
                  requestId,
                  status: 'accepted',
                  userId: user?._id
                });
              }
            } catch (error) {
              console.error('Error accepting request:', error);
              Alert.alert('Error', 'Failed to accept request. Please try again.');
            }
          },
        },
      ]
    );
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'emergency':
        return '#FF3B30';
      case 'help':
        return '#FF9500';
      case 'social':
        return '#34C759';
      default:
        return '#007AFF';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'emergency':
        return 'warning';
      case 'help':
        return 'hand-left';
      case 'social':
        return 'people';
      default:
        return 'help-circle';
    }
  };

  const renderRequestCard = (request: Request) => (
    <View key={request.id} style={styles.requestCard}>
      <View style={styles.requestHeader}>
        <View style={styles.requestTypeContainer}>
          <Ionicons
            name={getTypeIcon(request.type) as any}
            size={20}
            color={getTypeColor(request.type)}
          />
          <Text style={[styles.requestType, { color: getTypeColor(request.type) }]}>
            {request.type.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.timeAgo}>{request.timeAgo}</Text>
      </View>

      <Text style={styles.requestTitle}>{request.title}</Text>
      <Text style={styles.requestDescription}>{request.description}</Text>

      <View style={styles.requestDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="location" size={16} color="#8E8E93" />
          <Text style={styles.detailText}>{request.distance} km away</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="person" size={16} color="#8E8E93" />
          <Text style={styles.detailText}>
            {request.userAge}y, {request.userGender}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="people" size={16} color="#8E8E93" />
          <Text style={styles.detailText}>
            {request.acceptedBy}/{request.maxAcceptors} accepted
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.acceptButton,
          request.status === 'accepted' && styles.acceptedButton,
        ]}
        onPress={() => handleAcceptRequest(request.id)}
        disabled={request.status === 'accepted'}
      >
        <Text style={styles.acceptButtonText}>
          {request.status === 'accepted' ? 'ACCEPTED' : 'ACCEPT REQUEST'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#FF6B6B', '#4ECDC4']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Nearby Requests</Text>
          <Text style={styles.headerSubtitle}>
            {location ? 'Location enabled' : 'Enable location for nearby requests'}
          </Text>
        </View>
        <TouchableOpacity style={styles.locationButton} onPress={getLocationAsync}>
          <Ionicons name="location" size={24} color="white" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.requestsList}>
          {requests.map(renderRequestCard)}
        </View>

        <View style={styles.emptyState}>
          <Ionicons name="search" size={48} color="#C7C7CC" />
          <Text style={styles.emptyStateText}>Pull to refresh for new requests</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  locationButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 25,
    padding: 10,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  requestsList: {
    paddingTop: 20,
  },
  requestCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  requestTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requestType: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  timeAgo: {
    fontSize: 12,
    color: '#8E8E93',
  },
  requestTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  requestDescription: {
    fontSize: 14,
    color: '#3C3C43',
    lineHeight: 20,
    marginBottom: 16,
  },
  requestDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailText: {
    fontSize: 12,
    color: '#8E8E93',
    marginLeft: 4,
  },
  acceptButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  acceptedButton: {
    backgroundColor: '#34C759',
  },
  acceptButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#C7C7CC',
    marginTop: 12,
  },
});