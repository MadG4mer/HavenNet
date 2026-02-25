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
import { useAuth } from '@/contexts/AuthContext';
import ApiService from '@/services/api';
import SocketService from '@/services/socket';
import { COLORS, METRICS, TYPOGRAPHY } from '@/constants/Theme';
import { GlassSurface } from '@/components/ui/GlassSurface';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

const ChatList = ({ chatRooms, onSelectChat, loading }: any) => {
  if (loading) return <ActivityIndicator size="large" color={COLORS.electricCyan} style={{ marginTop: 50 }} />;
  if (chatRooms.length === 0) return (
    <View style={styles.emptyContainer}>
      <Ionicons name="chatbubbles-outline" size={64} color={COLORS.textTertiary} />
      <Text style={styles.emptyText}>No chats yet</Text>
    </View>
  );

  return (
    <ScrollView style={styles.chatList} showsVerticalScrollIndicator={false}>
      {chatRooms.map((chat: any, index: number) => (
        <Animated.View key={chat.id} entering={FadeInDown.delay(index * 50).duration(400)}>
          <TouchableOpacity
            style={styles.chatItem}
            onPress={() => onSelectChat(chat.id)}
          >
            <GlassSurface style={styles.chatItemGlass} intensity={25}>
              <View style={styles.chatItemContent}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{chat.otherUser.name.charAt(0)}</Text>
                  {chat.isActive && <View style={styles.onlineDot} />}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={styles.row}>
                    <Text style={styles.chatName}>{chat.otherUser.name}</Text>
                    <Text style={styles.chatTime}>{chat.lastMessageTime}</Text>
                  </View>
                  <Text style={styles.chatMsg} numberOfLines={1}>{chat.lastMessage || 'Start chatting...'}</Text>
                </View>
                {chat.unreadCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{chat.unreadCount}</Text>
                  </View>
                )}
              </View>
            </GlassSurface>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </ScrollView>
  );
};

const ChatView = ({ chat, messages, onGoBack, onSendMessage, scrollViewRef }: any) => {
  const [text, setText] = useState('');

  const send = () => {
    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText('');
  };

  const otherUserName = chat?.otherUser?.name || 'Chat';
  const isActive = chat?.isActive ?? false;

  return (
    <View style={{ flex: 1 }}>
      {/* Chat Header - plain View for reliable touch handling */}
      <View style={styles.chatHeader}>
        <View style={styles.chatHeaderBg} />
        <View style={styles.chatHeaderContent}>
          <TouchableOpacity onPress={onGoBack} style={styles.backBtn} activeOpacity={0.6}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerName} numberOfLines={1}>{otherUserName}</Text>
            <Text style={styles.headerStatus}>{isActive ? 'Active now' : 'Offline'}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 ? (
          <View style={{ alignItems: 'center', marginTop: 60, opacity: 0.4 }}>
            <Ionicons name="chatbubble-ellipses-outline" size={48} color={COLORS.textTertiary} />
            <Text style={{ color: COLORS.textTertiary, marginTop: 12, fontSize: 14 }}>No messages yet. Say hello!</Text>
          </View>
        ) : (
          messages.map((msg: any) => (
            <View key={msg.id} style={[styles.msgWrapper, msg.isFromUser ? styles.msgRight : styles.msgLeft]}>
              {msg.isFromUser ? (
                <LinearGradient
                  colors={['#4D61FC', '#B026FF']}
                  style={styles.bubbleRight}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.msgTextRight}>{msg.text}</Text>
                </LinearGradient>
              ) : (
                <View style={styles.bubbleLeft}>
                  <Text style={styles.msgTextLeft}>{msg.text}</Text>
                </View>
              )}
              <Text style={styles.msgTime}>{msg.timestamp}</Text>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.inputArea}>
        <GlassSurface style={{ borderRadius: 30 }} intensity={20}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Message..."
              placeholderTextColor={COLORS.textTertiary}
              value={text}
              onChangeText={setText}
              multiline
            />
            <TouchableOpacity onPress={send} style={styles.sendBtn}>
              <Ionicons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </GlassSurface>
      </View>
    </View>
  );
};

export default function ChatScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [chats, setChats] = useState<any[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (user) {
      loadChats();
    } else {
      setLoading(false);
      setChats([]);
    }
  }, [user]);

  useEffect(() => {
    if (selectedChatId) loadMessages(selectedChatId);
    else if (user) loadChats();
  }, [selectedChatId]);

  useEffect(() => {
    if (user) {
      const handleMsg = (data: any) => {
        if (data.chatId === selectedChatId) {
          setMessages(prev => [...prev, formatMsg(data)]);
          if (scrollViewRef.current) setTimeout(() => scrollViewRef.current?.scrollToEnd(), 100);
        }
        loadChats(); // Update last message in list
      };
      SocketService.on('messageReceived', handleMsg);
      return () => SocketService.off('messageReceived', handleMsg);
    }
  }, [user, selectedChatId]);

  const formatMsg = (data: any) => ({
    id: data.id || Math.random().toString(),
    text: data.text,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    isFromUser: data.isFromUser,
  });

  const loadChats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ApiService.getChats();
      setChats(res?.data?.chats || []);
      if (params.chatId && !selectedChatId) setSelectedChatId(params.chatId as string);
    } catch (e: any) {
      console.error('loadChats error:', e);
      setError(e.message || 'Failed to load chats');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (id: string) => {
    try {
      const res = await ApiService.getChat(id, { page: 1, limit: 50 });
      const msgs = res?.data?.chat?.messages || [];
      setMessages(msgs.map((m: any) => ({
        id: m.id,
        text: m.text,
        timestamp: new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isFromUser: m.isFromUser,
      })).reverse()); // API usually returns newest first
    } catch (e) { console.error(e); }
  };

  const sendMessage = async (text: string) => {
    if (!selectedChatId) return;
    try {
      // Optimistic update
      const tempMsg = { id: Math.random().toString(), text, timestamp: 'Now', isFromUser: true };
      setMessages(prev => [...prev, tempMsg]);
      if (scrollViewRef.current) scrollViewRef.current.scrollToEnd();

      await ApiService.sendMessage(selectedChatId, { text, type: 'text' });
    } catch (e) { console.error(e); }
  };

  const selectedChat = chats.find(c => c.id === selectedChatId);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[COLORS.deepBackground, '#1a0b2e']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {!selectedChatId && (
        <View style={styles.header}>
          <Text style={styles.title}>Chats</Text>
        </View>
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {selectedChatId && selectedChat ? (
          <ChatView
            chat={selectedChat}
            messages={messages}
            onGoBack={() => setSelectedChatId(null)}
            onSendMessage={sendMessage}
            scrollViewRef={scrollViewRef}
          />
        ) : loading ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color={COLORS.electricCyan} />
            <Text style={[styles.emptyText, { marginTop: 16 }]}>Loading chats...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="cloud-offline-outline" size={64} color={COLORS.textTertiary} />
            <Text style={styles.emptyText}>{error}</Text>
            <TouchableOpacity
              style={{ marginTop: 16, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 20, backgroundColor: COLORS.neonViolet }}
              onPress={loadChats}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : chats.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles-outline" size={64} color={COLORS.textTertiary} />
            <Text style={styles.emptyText}>No chats yet</Text>
            <Text style={[styles.emptyText, { fontSize: 14, marginTop: 8 }]}>
              Accept a help request to start chatting
            </Text>
          </View>
        ) : (
          <ChatList chatRooms={chats} onSelectChat={setSelectedChatId} loading={false} />
        )}
      </KeyboardAvoidingView>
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
    paddingBottom: 10,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: '#fff',
  },
  chatList: {
    padding: 20,
    paddingBottom: 120,
  },
  chatItem: {
    marginBottom: 12,
  },
  chatItemGlass: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  chatItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    // GlassSurface has internal padding but explicit padding here works better for row layout
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.deepBackground,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  chatName: {
    ...TYPOGRAPHY.h3,
    fontSize: 16,
    color: '#fff',
  },
  chatTime: {
    fontSize: 12,
    color: COLORS.textTertiary,
  },
  chatMsg: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  badge: {
    backgroundColor: COLORS.neonViolet,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  badgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 100,
    opacity: 0.5,
  },
  emptyText: {
    color: COLORS.textSecondary,
    marginTop: 16,
    fontSize: 16,
  },
  chatHeader: {
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  chatHeaderBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(25, 25, 40, 0.95)',
  },
  chatHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backBtn: {
    marginRight: 16,
    padding: 4,
  },
  headerName: {
    ...TYPOGRAPHY.h3,
    fontSize: 18,
    color: '#fff',
  },
  headerStatus: {
    fontSize: 12,
    color: COLORS.electricCyan,
  },
  messagesList: {
    padding: 20,
    paddingBottom: 20,
  },
  msgWrapper: {
    marginBottom: 16,
    maxWidth: '80%',
  },
  msgLeft: {
    alignSelf: 'flex-start',
  },
  msgRight: {
    alignSelf: 'flex-end',
  },
  bubbleLeft: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  bubbleRight: {
    padding: 12,
    borderRadius: 16,
    borderBottomRightRadius: 4,
  },
  msgTextLeft: {
    color: '#fff',
    fontSize: 15,
  },
  msgTextRight: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
  },
  msgTime: {
    fontSize: 10,
    color: COLORS.textTertiary,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputArea: {
    padding: 16,
    paddingBottom: 30,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    maxHeight: 100,
  },
  sendBtn: {
    marginLeft: 12,
    backgroundColor: COLORS.neonViolet,
    padding: 10,
    borderRadius: 20,
  }
});