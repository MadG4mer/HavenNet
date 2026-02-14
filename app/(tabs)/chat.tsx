import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Dimensions,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, router } from 'expo-router';
import * as Location from 'expo-location';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../services/api';
import SocketService from '../../services/socket';

const { width } = Dimensions.get('window');

interface ChatRoom {
  id: string;
  requestTitle: string;
  otherUser: {
    id: string;
    name: string;
    age: number;
    gender: string;
  };
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isActive: boolean;
}

interface Message {
  id: string;
  text: string;
  timestamp: string;
  isFromUser: boolean;
  type: 'text' | 'image' | 'location' | 'voice';
}

const ChatList = ({ chatRooms, onSelectChat, loading }: { chatRooms: ChatRoom[], onSelectChat: (id: string) => void, loading: boolean }) => {
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading chats...</Text>
      </View>
    );
  }

  if (chatRooms.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="chatbubbles-outline" size={64} color="#8E8E93" />
        <Text style={styles.emptyTitle}>No chats yet</Text>
        <Text style={styles.emptySubtitle}>Accept requests to start chatting with people</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.chatList} showsVerticalScrollIndicator={false}>
      {chatRooms.map((chat) => (
      <TouchableOpacity
        key={chat.id}
        style={[styles.chatItem, !chat.isActive && styles.inactiveChatItem]}
        onPress={() => onSelectChat(chat.id)}
      >
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{chat.otherUser.name.charAt(0)}</Text>
          </View>
          {chat.isActive && <View style={styles.onlineIndicator} />}
        </View>

        <View style={styles.chatDetails}>
          <View style={styles.chatHeader}>
            <Text style={styles.chatName}>{chat.otherUser.name}</Text>
            <Text style={styles.chatTime}>{chat.lastMessageTime}</Text>
          </View>
          <Text style={styles.requestTitle}>{chat.requestTitle}</Text>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {chat.lastMessage}
          </Text>
        </View>

        {chat.unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadCount}>{chat.unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const ChatView = ({ chat, messages, onGoBack, onShareLocation, onSendMessage, onLoadMore, hasMoreMessages, loadingMore, scrollViewRef }: any) => {
  const [newMessage, setNewMessage] = useState('');

  const handleSend = () => {
    if (!newMessage.trim()) return;
    onSendMessage(newMessage.trim());
    setNewMessage('');
  };

  return (
    <View style={styles.chatView}>
      {/* Chat Header */}
      <View style={styles.chatViewHeader}>
        <TouchableOpacity style={styles.backButton} onPress={onGoBack}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View style={styles.chatViewHeaderInfo}>
          <Text style={styles.chatViewName}>{chat.otherUser.name}</Text>
          <Text style={styles.chatViewStatus}>
            {chat.isActive ? 'Active now' : 'Offline'}
          </Text>
        </View>
        <TouchableOpacity style={styles.locationButton} onPress={onShareLocation}>
          <Ionicons name="location" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        onScroll={onLoadMore}
        scrollEventThrottle={16}
      >
        {loadingMore && <ActivityIndicator style={{ marginVertical: 20 }} size="small" color="#667eea" />}
        {!hasMoreMessages && messages.length > 0 && <Text style={styles.noMoreMessagesText}>Beginning of conversation</Text>}
        {messages.map((msg: Message) => <MessageItem key={msg.id} message={msg} />)}
      </ScrollView>

      {/* Message Input */}
      <View style={styles.messageInputContainer}>
        <TextInput style={styles.messageInput} placeholder="Type a message..." value={newMessage} onChangeText={setNewMessage} multiline />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Ionicons name="send" size={24} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const MessageItem = ({ message }: { message: Message }) => (
  <View style={[styles.messageContainer, message.isFromUser ? styles.userMessage : styles.otherMessage]}>
    {message.type === 'location' ? (
      <TouchableOpacity style={styles.locationMessage}>
        <Ionicons name="location" size={20} color="#007AFF" />
        <Text style={styles.locationText}>Live location shared</Text>
        <Ionicons name="chevron-forward" size={16} color="#007AFF" />
      </TouchableOpacity>
    ) : (
      <Text style={[styles.messageText, message.isFromUser ? styles.userMessageText : styles.otherMessageText]}>
        {message.text}
      </Text>
    )}
    <Text style={styles.messageTime}>{message.timestamp}</Text>
  </View>
);

export default function ChatScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);

  const currentPageRef = useRef(1);

  const scrollViewRef = useRef<ScrollView>(null);
  
  useEffect(() => {
    if (user) {
      loadChatRooms();
    }
  }, [user]);

  useEffect(() => {
    if (selectedChat) {
      // Clear the param from the URL so it doesn't stick on back navigation
      if (params.chatId) {
        router.setParams({ chatId: undefined });
      }
      // Reset pagination and load initial messages
      setMessages([]);
      setPage(1);
      currentPageRef.current = 1;
      setHasMoreMessages(true);
      loadMessages(selectedChat, 1);
    } else {
      loadChatRooms();
    }
  }, [selectedChat]);

  useEffect(() => {
    if (!user) return;

    const handleMessageReceived = (data: any) => {
      if (data.chatId === selectedChat) {
        const newMessage: Message = {
          id: data.id,
          text: data.text,
          timestamp: new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isFromUser: data.isFromUser,
          type: data.type || 'text',
        };
        setMessages(prev => {
          // Double-check for duplicates to prevent race conditions
          if (prev.some((m: Message) => m.id === newMessage.id)) return prev;
          return [...prev, newMessage];
        });
      }
      // Update chat room with new message
      setChatRooms(prev => prev.map(chat => 
        chat.id === data.chatId 
          ? {
              ...chat,
              lastMessage: data.text,
              lastMessageTime: 'now',
              unreadCount: data.isFromUser ? chat.unreadCount : (chat.unreadCount || 0) + 1
            }
          : chat
      ));
    };

    const handleUserStatusUpdate = (data: any) => {
      setChatRooms(prev => prev.map(chat => ({
        ...chat,
        isActive: data.users.some((u: any) => u.userId === chat.otherUser.id && u.isOnline)
      })));
    };

    SocketService.on('messageReceived', handleMessageReceived);
    SocketService.on('userStatusUpdate', handleUserStatusUpdate);

    // Cleanup function to remove listeners
    return () => {
      SocketService.off('messageReceived', handleMessageReceived);
      SocketService.off('userStatusUpdate', handleUserStatusUpdate);
    };
  }, [user, selectedChat]); // Re-run if selectedChat changes to get the correct closure

  const loadChatRooms = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getChats();
      const chats = response?.data?.chats || [];
      
      const formattedChats = chats.map((chat: any) => ({
        id: chat.id,
        requestTitle: chat.requestTitle,
        otherUser: {
          id: chat.otherUser._id,
          name: chat.otherUser.name,
          age: chat.otherUser.age,
          gender: chat.otherUser.gender,
        },
        lastMessage: chat.lastMessage,
        lastMessageTime: chat.lastMessageTime ? new Date(chat.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        unreadCount: chat.unreadCount,
        isActive: chat.isActive,
      }));

      // Deduplicate chats by ID to prevent duplicate key warnings
      const uniqueChats = formattedChats.filter((chat: ChatRoom, index: number, self: ChatRoom[]) => 
        index === self.findIndex((c: ChatRoom) => c.id === chat.id)
      );      setChatRooms(uniqueChats);

      const chatIdFromParams = params.chatId;
      if (chatIdFromParams && typeof chatIdFromParams === 'string' && uniqueChats.some((c: ChatRoom) => c.id === chatIdFromParams)) {
        setSelectedChat(chatIdFromParams);
      }
    } catch (error) {
      console.error('Error loading chat rooms:', error);
      Alert.alert('Error', 'Failed to load chats');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (chatId: string, pageToLoad: number) => {
    if (loadingMore || !hasMoreMessages) return;

    try {
      setLoadingMore(true);
      const response = await ApiService.getChat(chatId, { page: pageToLoad, limit: 20 });
      const chat = response?.data?.chat;
      
      const newMessages = chat.messages?.map((msg: any) => ({
        id: msg.id,
        text: msg.text,
        timestamp: new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isFromUser: msg.isFromUser,
        type: 'text',
      })) || [];

      if (newMessages.length > 0) {
        setMessages(prev => {
          // Filter out any messages that already exist to prevent duplicates
          const filteredNewMessages = newMessages.filter((newMsg: Message) => 
            !prev.some((existingMsg: Message) => existingMsg.id === newMsg.id)
          );
          return [...filteredNewMessages, ...prev];
        });
        setPage(pageToLoad + 1);
        currentPageRef.current = pageToLoad + 1;
      } else {
        setHasMoreMessages(false);
      }
      
      // Mark messages as read
      await ApiService.markMessagesAsRead(chatId);
    } catch (error) {
      console.error('Error loading messages:', error);
      Alert.alert('Error', 'Failed to load messages');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleLoadMore = ({ nativeEvent }: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
    const isCloseToTop = contentOffset.y < 50;

    if (isCloseToTop && !loadingMore && hasMoreMessages && selectedChat) {
      loadMessages(selectedChat, currentPageRef.current);
    }
  };

  const sendMessage = async (messageText: string) => {
    if (!messageText || !selectedChat || sendingMessage) return;

    setSendingMessage(true);

    try {
      // The message will be added to the state via the socket listener
      await ApiService.sendMessage(selectedChat, {
        text: messageText,
        type: 'text'
      });

    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const sendLocationMessage = async () => {
    if (!selectedChat) return;
    try {
      const currentLocation = await Location.getCurrentPositionAsync({});
      await ApiService.sendMessage(selectedChat, {
        text: 'Live location shared',
        type: 'location',
        location: {
          coordinates: [currentLocation.coords.longitude, currentLocation.coords.latitude]
        }
      });
    } catch (error) {
      console.error('Error sending location message:', error);
      Alert.alert('Error', 'Failed to share location');
    }
  };

  const shareLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to share location');
        return;
      }

      Alert.alert(
        'Share Location',
        'Are you sure you want to share your live location?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Share',
            onPress: async () => {
              await sendLocationMessage();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error requesting location permission:', error);
      Alert.alert('Error', 'Could not access location');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {selectedChat ? (
        <>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
          >
            <LinearGradient
              colors={['#FF6B6B', '#4ECDC4']}
              style={styles.chatViewHeaderGradient}
            >
              <ChatView
                chat={chatRooms.find(c => c.id === selectedChat)}
                messages={messages}
                onGoBack={() => setSelectedChat(null)}
                onShareLocation={shareLocation}
                onSendMessage={sendMessage}
                onLoadMore={handleLoadMore}
                hasMoreMessages={hasMoreMessages}
                loadingMore={loadingMore}
                scrollViewRef={scrollViewRef}
              />
            </LinearGradient>
          </KeyboardAvoidingView>
        </>
      ) : (
        <>
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.header}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.headerContent}>
                <Text style={styles.headerTitle}>Chats</Text>
                <Text style={styles.headerSubtitle}>
                  {chatRooms.filter(chat => chat.isActive).length} active conversations
                </Text>
              </View>
            </LinearGradient>
            <ChatList chatRooms={chatRooms} onSelectChat={setSelectedChat} loading={loading} />
        </>
      )}
    </View>
  );
};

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
  chatList: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  chatItem: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  inactiveChatItem: {
    opacity: 0.7,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#34C759',
    borderWidth: 2,
    borderColor: 'white',
  },
  chatDetails: {
    flex: 1,
    marginLeft: 16,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  chatTime: {
    fontSize: 12,
    color: '#8E8E93',
  },
  requestTitle: {
    fontSize: 12,
    color: '#667eea',
    fontWeight: '600',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
    color: '#3C3C43',
  },
  unreadBadge: {
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
  },
  unreadCount: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  chatView: {
    flex: 1,
  },
  chatViewHeaderGradient: {
    paddingTop: 50,
    flex: 1,
  },
  chatViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,

    paddingVertical: 16,
  },
  backButton: {
    padding: 8,
  },
  chatViewHeaderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  chatViewName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  chatViewStatus: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  locationButton: {
    padding: 8,
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  messageContainer: {
    marginBottom: 16,
    maxWidth: '80%',
  },
  userMessage: {
    alignSelf: 'flex-end',
  },
  otherMessage: {
    alignSelf: 'flex-start',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  userMessageText: {
    backgroundColor: '#667eea',
    color: 'white',
  },
  otherMessageText: {
    backgroundColor: 'white',
    color: '#1C1C1E',
  },
  locationMessage: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  locationText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
    flex: 1,
    marginLeft: 8,
  },
  messageTime: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
    textAlign: 'center',
  },
  messageInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#667eea',
    borderRadius: 24,
    padding: 12,
    marginLeft: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8E8E93',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 24,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 22,
  },
  noMoreMessagesText: {
    textAlign: 'center',
    color: '#8E8E93',
    marginVertical: 20,
    fontSize: 12,
  },
  loadMoreButton: {
    backgroundColor: '#667eea',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignSelf: 'center',
    marginVertical: 10,
  },
  loadMoreText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});