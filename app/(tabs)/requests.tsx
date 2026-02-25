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
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import ApiService from '@/services/api';
import SocketService from '@/services/socket';
import { COLORS, METRICS, TYPOGRAPHY } from '@/constants/Theme';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { LiquidButton } from '@/components/ui/LiquidButton';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';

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
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user) {
      loadRequests();
    }
  }, [user, activeTab]);

  useEffect(() => {
    if (user) {
      SocketService.on('newNearbyRequest', (requestData: any) => {
        if (activeTab === 'received') loadRequests();
      });

      SocketService.on('requestStatusUpdate', (data: any) => {
        const updateList = (list: UserRequest[]) => list.map(req =>
          req.id === data.requestId
            ? { ...req, status: data.status, acceptedBy: data.acceptedCount || req.acceptedBy }
            : req
        );
        if (activeTab === 'sent') setSentRequests(prev => updateList(prev));
        else setReceivedRequests(prev => updateList(prev));
      });

      SocketService.on('newResponse', (data: any) => {
        if (activeTab === 'sent') {
          setSentRequests(prev => prev.map(req => req.id === data.requestId ? { ...req, responses: req.responses + 1 } : req));
        }
      });

      return () => {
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
        const response = await ApiService.getMyRequests();
        setSentRequests(transformRequests(response?.data?.requests || []));
      } else {
        const response = await ApiService.getAcceptedRequests();
        setReceivedRequests(transformRequests(response?.data?.requests || []));
      }
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const transformRequests = (requests: any[]): UserRequest[] => {
    return requests.map((req: any) => ({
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

  const onRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  const handleCancelRequest = async (requestId: string) => {
    Alert.alert('Cancel Request', 'Are you sure?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes', style: 'destructive', onPress: async () => {
          try {
            await ApiService.updateRequestStatus(requestId, 'cancelled');
            loadRequests();
          } catch (error) { Alert.alert('Error', 'Failed to cancel'); }
        }
      },
    ]);
  };

  const handleStartChat = async (requestId: string) => {
    try {
      const response = await ApiService.getRequest(requestId);
      const otherUserId = response.data.request.requester._id;
      const chatResponse = await ApiService.getChatForRequest(requestId, otherUserId);
      if (chatResponse?.data?.chatId) {
        router.push({ pathname: '/(tabs)/chat', params: { chatId: chatResponse.data.chatId } });
      }
    } catch (error) { Alert.alert('Error', 'Failed to start chat'); }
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

  const renderRequestCard = (request: UserRequest, isSent: boolean, index: number) => (
    <Animated.View
      entering={FadeInDown.delay(index * 100).springify()}
      layout={Layout.springify()}
      key={request.id}
      style={styles.cardWrapper}
    >
      <GlassSurface style={styles.requestCard} intensity={25}>
        <View style={styles.requestHeader}>
          <View style={[styles.tag, { borderColor: getTypeColor(request.type) }]}>
            <Ionicons name={getTypeIcon(request.type) as any} size={14} color={getTypeColor(request.type)} />
            <Text style={[styles.tagText, { color: getTypeColor(request.type) }]}>{request.type.toUpperCase()}</Text>
          </View>
          <Text style={[styles.statusText, { color: request.status === 'active' ? COLORS.success : COLORS.textTertiary }]}>{request.status.toUpperCase()}</Text>
        </View>

        <Text style={styles.requestTitle}>{request.title}</Text>
        <Text style={styles.requestDescription} numberOfLines={2}>{request.description}</Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Ionicons name="people-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.statText}>{request.acceptedBy}/{request.maxAcceptors}</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="chatbubble-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.statText}>{request.responses}</Text>
          </View>
          <Text style={styles.timeText}>{request.createdAt}</Text>
        </View>

        <View style={styles.actions}>
          {isSent ? (
            <>
              <LiquidButton
                title="View"
                onPress={() => Alert.alert(request.title, request.description)}
                variant="glass"
                style={{ flex: 1, marginRight: 8 }}
              />
              {request.status === 'active' && (
                <TouchableOpacity style={styles.cancelButton} onPress={() => handleCancelRequest(request.id)}>
                  <Ionicons name="close-circle" size={24} color={COLORS.error} />
                </TouchableOpacity>
              )}
            </>
          ) : (
            <>
              <LiquidButton
                title="Chat"
                onPress={() => handleStartChat(request.id)}
                variant="secondary"
                style={{ flex: 1, marginRight: 8 }}
              />
              <LiquidButton
                title="Location"
                onPress={() => router.push(`/map/${request.id}`)}
                style={{ flex: 1 }}
              />
            </>
          )}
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

      {/* Orbs */}
      <View style={styles.orb1} />
      <View style={styles.orb2} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Requests</Text>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
            onPress={() => setActiveTab('sent')}
          >
            <Text style={[styles.tabText, activeTab === 'sent' && styles.activeTabText]}>Sent</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'received' && styles.activeTab]}
            onPress={() => setActiveTab('received')}
          >
            <Text style={[styles.tabText, activeTab === 'received' && styles.activeTabText]}>Received</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.electricCyan} />}
      >
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.electricCyan} style={{ marginTop: 50 }} />
        ) : (
          <>
            {activeTab === 'sent' ? sentRequests.map((r, i) => renderRequestCard(r, true, i)) : receivedRequests.map((r, i) => renderRequestCard(r, false, i))}

            {((activeTab === 'sent' && sentRequests.length === 0) || (activeTab === 'received' && receivedRequests.length === 0)) && (
              <View style={styles.emptyState}>
                <Ionicons name={activeTab === 'sent' ? "send-outline" : "mail-open-outline"} size={64} color={COLORS.textTertiary} />
                <Text style={styles.emptyText}>No {activeTab} requests</Text>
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
    backgroundColor: COLORS.deepBackground,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    ...TYPOGRAPHY.h1,
    fontSize: 28,
    color: '#fff',
    marginBottom: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  tabText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#fff',
  },
  content: {
    padding: 20,
    paddingTop: 0,
    paddingBottom: 120,
  },
  cardWrapper: {
    marginBottom: 16,
  },
  requestCard: {
    borderRadius: 20,
    overflow: 'hidden',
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
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  requestTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 18,
    color: '#fff',
    marginBottom: 6,
  },
  requestDescription: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 10,
    borderRadius: 10,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    gap: 4,
  },
  statText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  timeText: {
    color: COLORS.textTertiary,
    fontSize: 12,
    marginLeft: 'auto',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelButton: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 80,
    opacity: 0.5,
  },
  emptyText: {
    color: COLORS.textSecondary,
    marginTop: 16,
    fontSize: 16,
  },
  orb1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: COLORS.neonViolet,
    opacity: 0.05,
    top: 50,
    right: -100,
  },
  orb2: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: COLORS.electricCyan,
    opacity: 0.05,
    bottom: 100,
    left: -50,
  }
});