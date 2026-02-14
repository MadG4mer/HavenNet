import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../services/api';
import SocketService from '../../services/socket';

const { width } = Dimensions.get('window');

interface UserRequest {
  id: string;
  title: string;
  description: string;
  type: 'emergency' | 'help' | 'social';
  status: 'active' | 'accepted' | 'completed' | 'expired';
  createdAt: string;
  acceptedBy: number;
  maxAcceptors: number;
  responses: number;
}

export default function RequestsScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'sent' | 'received'>('sent');
  const [sentRequests, setSentRequests] = useState<UserRequest[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<UserRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadRequests();
    }
  }, [user, activeTab]);

  // Real-time socket listeners
  useEffect(() => {
    if (user) {
      // Listen for new nearby requests
      SocketService.on('newNearbyRequest', (requestData: any) => {
        console.log('New nearby request received:', requestData);
        
        // Refresh received requests if on that tab
        if (activeTab === 'received') {
          loadRequests();
        }
      });

      // Listen for request status updates
      SocketService.on('requestStatusUpdate', (data: any) => {
        console.log('Request status updated:', data);
        
        // Update local state
        if (activeTab === 'sent') {
          setSentRequests(prev => 
            prev.map(req => 
              req.id === data.requestId 
                ? { ...req, status: data.status, acceptedBy: data.acceptedCount || req.acceptedBy }
                : req
            )
          );
        } else {
          setReceivedRequests(prev => 
            prev.map(req => 
              req.id === data.requestId 
                ? { ...req, status: data.status, acceptedBy: data.acceptedCount || req.acceptedBy }
                : req
            )
          );
        }
        
        // Log status updates
        if (data.status === 'accepted' || data.status === 'completed') {
          console.log(`Request ${data.requestId} has been ${data.status}`);
        }
      });

      // Listen for new responses
      SocketService.on('newResponse', (data: any) => {
        console.log('New response received:', data);
        
        // Update response count in local state
        if (activeTab === 'sent') {
          setSentRequests(prev => 
            prev.map(req => 
              req.id === data.requestId 
                ? { ...req, responses: req.responses + 1 }
                : req
            )
          );
        }
        
        // Log new response
        console.log(`New response received for request ${data.requestId}`);
      });

      return () => {
        // Clean up listeners
        SocketService.off('newNearbyRequest');
        SocketService.off('requestStatusUpdate');
        SocketService.off('newResponse');
      };
    }
  }, [user, activeTab]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      
      if (activeTab === 'sent') {
        // Load user's own requests
        const response = await ApiService.getMyRequests();
        const requests = response?.data?.requests || [];
        const formattedRequests = requests.map((req: any) => ({
          id: req._id,
          title: req.title,
          description: req.description,
          type: req.type,
          status: req.status,
          createdAt: formatTimeAgo(req.createdAt),
          acceptedBy: req.acceptedBy?.length || 0,
          maxAcceptors: req.maxAcceptors || 5,
          responses: req.responses?.length || 0,
        }));
        setSentRequests(formattedRequests);
      } else {
        // Load requests user has accepted or can accept
        const response = await ApiService.getAcceptedRequests();
        const acceptedRequests = response?.data?.requests || [];
        const formattedRequests = acceptedRequests.map((req: any) => ({
          id: req._id,
          title: req.title,
          description: req.description,
          type: req.type,
          status: req.status,
          createdAt: formatTimeAgo(req.createdAt),
          acceptedBy: req.acceptedBy?.length || 0,
          maxAcceptors: req.maxAcceptors || 5,
          responses: req.responses?.length || 0,
        }));
        setReceivedRequests(formattedRequests);
      }
    } catch (error) {
      console.error('Error loading requests:', error);
      Alert.alert('Error', 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'just now';
    if (diffInMinutes < 60) return `${diffInMinutes} min ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  };

  const handleCancelRequest = async (requestId: string) => {
    Alert.alert(
      'Cancel Request',
      'Are you sure you want to cancel this request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            try {
              await ApiService.updateRequestStatus(requestId, 'cancelled');
              loadRequests(); // Reload requests
              Alert.alert('Success', 'Request cancelled successfully');
            } catch (error) {
              console.error('Error cancelling request:', error);
              Alert.alert('Error', 'Failed to cancel request');
            }
          },
        },
      ]
    );
  };

  const handleStartChat = async (requestId: string) => {
    try {
      // Get request details to find the creator
      const response = await ApiService.getRequest(requestId);
      const otherUserId = response.data.request.requester._id;
      
      // Create or get existing chat
      const chatResponse = await ApiService.getChatForRequest(requestId, otherUserId);
      const chatId = chatResponse?.data?.chatId;
      
      if (chatId) {
        router.push({
          pathname: '/(tabs)/chat',
          params: { chatId },
        });
      }
    } catch (error) {
      console.error('Error starting chat:', error);
      Alert.alert('Error', 'Failed to start chat');
    }
  };

  const handleViewLocation = async (requestId: string) => {
    router.push(`/map/${requestId}`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#34C759';
      case 'accepted':
        return '#007AFF';
      case 'completed':
        return '#8E8E93';
      case 'expired':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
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

  const renderRequestCard = (request: UserRequest, isSent: boolean) => (
    <View key={request.id} style={styles.requestCard}>
      <View style={styles.requestHeader}>
        <View style={styles.requestTypeContainer}>
          <Ionicons
            name={getTypeIcon(request.type) as any}
            size={18}
            color={getTypeColor(request.type)}
          />
          <Text style={[styles.requestType, { color: getTypeColor(request.type) }]}>
            {request.type.toUpperCase()}
          </Text>
        </View>
        <View style={styles.statusContainer}>
          <View
            style={[styles.statusDot, { backgroundColor: getStatusColor(request.status) }]}
          />
          <Text style={[styles.statusText, { color: getStatusColor(request.status) }]}>
            {request.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={styles.requestTitle}>{request.title}</Text>
      <Text style={styles.requestDescription}>{request.description}</Text>

      <View style={styles.requestStats}>
        <View style={styles.statItem}>
          <Ionicons name="people" size={16} color="#8E8E93" />
          <Text style={styles.statText}>
            {request.acceptedBy}/{request.maxAcceptors} accepted
          </Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="chatbubble" size={16} color="#8E8E93" />
          <Text style={styles.statText}>{request.responses} responses</Text>
        </View>
        <Text style={styles.timeText}>{request.createdAt}</Text>
      </View>

      <View style={styles.cardActions}>
        {isSent ? (
          <>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => Alert.alert('Request Details', `Title: ${request.title}\n\nDescription: ${request.description}\n\nStatus: ${request.status}`)}
            >
              <Ionicons name="eye" size={20} color="#007AFF" />
              <Text style={styles.actionButtonText}>View Details</Text>
            </TouchableOpacity>
            {request.status === 'active' && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.dangerButton]}
                onPress={() => handleCancelRequest(request.id)}
              >
                <Ionicons name="close" size={20} color="#FF3B30" />
                <Text style={[styles.actionButtonText, { color: '#FF3B30' }]}>Cancel</Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => handleStartChat(request.id)}
            >
              <Ionicons name="chatbubble" size={20} color="#007AFF" />
              <Text style={styles.actionButtonText}>Chat</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionButton, styles.primaryButton]}
              onPress={() => handleViewLocation(request.id)}
            >
              <Ionicons name="location" size={20} color="white" />
              <Text style={[styles.actionButtonText, { color: 'white' }]}>View Location</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#8360c3', '#2ebf91']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>My Requests</Text>
          <Text style={styles.headerSubtitle}>Manage your requests and responses</Text>
        </View>
      </LinearGradient>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
          onPress={() => setActiveTab('sent')}
        >
          <Text style={[styles.tabText, activeTab === 'sent' && styles.activeTabText]}>
            Sent ({sentRequests.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'received' && styles.activeTab]}
          onPress={() => setActiveTab('received')}
        >
          <Text style={[styles.tabText, activeTab === 'received' && styles.activeTabText]}>
            Received ({receivedRequests.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8360c3" />
            <Text style={styles.loadingText}>Loading requests...</Text>
          </View>
        ) : (
          <>
            <View style={styles.requestsList}>
              {activeTab === 'sent'
                ? sentRequests.map(request => renderRequestCard(request, true))
                : receivedRequests.map(request => renderRequestCard(request, false))}
            </View>

            {((activeTab === 'sent' && sentRequests.length === 0) ||
              (activeTab === 'received' && receivedRequests.length === 0)) && (
              <View style={styles.emptyState}>
                <Ionicons
                  name={activeTab === 'sent' ? 'send' : 'mail'}
                  size={64}
                  color="#C7C7CC"
                />
                <Text style={styles.emptyStateTitle}>
                  No {activeTab} requests
                </Text>
                <Text style={styles.emptyStateText}>
                  {activeTab === 'sent'
                    ? 'Create your first request to connect with nearby people'
                    : 'Accept requests from nearby users to help them out'}
                </Text>
              </View>
            )}
          </>
        )}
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
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginTop: -10,
    borderRadius: 16,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  activeTab: {
    backgroundColor: '#8360c3',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8E8E93',
  },
  activeTabText: {
    color: 'white',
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
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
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
  requestStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  statText: {
    fontSize: 12,
    color: '#8E8E93',
    marginLeft: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#8E8E93',
    marginLeft: 'auto',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F2F2F7',
    flex: 1,
    marginHorizontal: 4,
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  dangerButton: {
    backgroundColor: '#FFF2F2',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 22,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8E8E93',
  },
});