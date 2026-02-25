import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import ApiService from '@/services/api';
import ImageService from '@/services/image';
import { COLORS, METRICS, TYPOGRAPHY, GRADIENTS } from '@/constants/Theme';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { GlassInput } from '@/components/ui/GlassInput';
import { GenderSelector } from '@/components/ui/GenderSelector';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  FadeInDown
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const HEADER_HEIGHT = 280;

interface UserProfile {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  bio: string;
  phone: string;
  email: string;
  location: string;
  profileImage?: string;
}

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    age: 0,
    gender: 'other',
    bio: '',
    phone: '',
    email: '',
    location: '',
  });

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    requestsSent: 0,
    requestsAccepted: 0,
    helpfulRating: 0,
    responseTime: '0 min',
  });
  const [settings, setSettings] = useState({
    emergencyNotifications: true,
    locationSharing: true,
  });

  const [uploadingImage, setUploadingImage] = useState(false);
  const scrollY = useSharedValue(0);

  useEffect(() => {
    if (user) {
      loadProfile();
      loadUserStats();
    }
  }, [user]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getUserProfile();
      const userProfile = response?.data?.user || {};
      setProfile({
        name: userProfile.name || '',
        age: userProfile.age || 0,
        gender: userProfile.gender || 'other',
        bio: userProfile.bio || '',
        phone: userProfile.phone || '',
        email: userProfile.email || '',
        location: userProfile.location?.address || '',
        profileImage: userProfile.profileImage,
      });
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const loadUserStats = async () => {
    // Mock stats for now if API fails or is empty, to show UI
    setStats({
      requestsSent: 12,
      requestsAccepted: 5,
      helpfulRating: 4.8,
      responseTime: '2 min',
    });
  };

  const handleProfileImageEdit = () => {
    ImageService.showImagePickerOptions(async (imageData: any) => {
      try {
        setUploadingImage(true);
        const imageUrl = await ImageService.uploadProfileImage(imageData);
        setProfile(prev => ({ ...prev, profileImage: imageUrl }));
        Alert.alert('Success', 'Profile picture updated!');
      } catch (error: any) {
        console.error('Profile image upload error:', error);
        Alert.alert('Error', error.message || 'Failed to update profile picture');
      } finally {
        setUploadingImage(false);
      }
    });
  };

  const scrollHandler = useAnimatedScrollHandler(event => {
    scrollY.value = event.contentOffset.y;
  });

  const headerStyle = useAnimatedStyle(() => {
    return {
      height: interpolate(scrollY.value, [-100, 0], [HEADER_HEIGHT + 100, HEADER_HEIGHT], 'clamp'),
      transform: [
        { translateY: interpolate(scrollY.value, [-100, 0], [-50, 0], 'clamp') },
        { scale: interpolate(scrollY.value, [-100, 0], [1.2, 1], 'clamp') },
      ]
    };
  });

  const renderStatCard = (title: string, value: string | number, icon: string, index: number) => (
    <Animated.View
      entering={FadeInDown.delay(index * 100).springify()}
      style={styles.statCardWrapper}
    >
      <GlassSurface style={styles.statCard} intensity={30}>
        <LinearGradient
          colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.01)']}
          style={styles.statGradient}
        >
          <Ionicons name={icon as any} size={24} color={COLORS.electricCyan} />
          <Text style={styles.statValue}>{value}</Text>
          <Text style={styles.statTitle}>{title}</Text>
        </LinearGradient>
      </GlassSurface>
    </Animated.View>
  );

  const renderSettingItem = (title: string, subtitle: string, value: boolean, onChange: (v: boolean) => void) => (
    <View style={styles.settingItem}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#333', true: COLORS.neonViolet }}
        thumbColor={'#fff'}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Parallax Header Image Background */}
      <Animated.Image
        source={{ uri: profile.profileImage || 'https://via.placeholder.com/400' }}
        style={[styles.headerImage, headerStyle]}
        blurRadius={Platform.OS === 'ios' ? 20 : 10}
      />
      <LinearGradient
        colors={['transparent', COLORS.deepBackground]}
        style={[styles.headerGradient, { height: HEADER_HEIGHT + 50 }]}
      />

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileHeaderContent}>
          <TouchableOpacity style={styles.avatarContainer} onPress={handleProfileImageEdit}>
            {profile.profileImage ? (
              <Image source={{ uri: profile.profileImage }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarText}>{profile.name?.[0] || '?'}</Text>
              </View>
            )}
            {uploadingImage ? (
              <View style={[styles.editBadge, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
                <ActivityIndicator size="small" color="#fff" />
              </View>
            ) : (
              <View style={styles.editBadge}>
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            )}
          </TouchableOpacity>

          <Text style={styles.userName}>{profile.name}</Text>
          <Text style={styles.userHandle}>@{profile.name.toLowerCase().replace(/\s/g, '')}</Text>

          <TouchableOpacity
            style={styles.editProfileBtn}
            onPress={() => setIsEditing(!isEditing)}
          >
            <Text style={styles.editProfileText}>{isEditing ? 'Save Profile' : 'Edit Profile'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          {renderStatCard('Sent', stats.requestsSent, 'send', 1)}
          {renderStatCard('Rating', stats.helpfulRating, 'star', 2)}
          {renderStatCard('Time', stats.responseTime, 'time', 3)}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>
          <GlassSurface style={styles.detailsCard} intensity={25}>
            {isEditing ? (
              <>
                <GlassInput label="Name" value={profile.name} onChangeText={t => setProfile({ ...profile, name: t })} icon="person" />
                <GlassInput label="Bio" value={profile.bio} onChangeText={t => setProfile({ ...profile, bio: t })} icon="information-circle" />
                <GenderSelector value={profile.gender} onChange={v => setProfile({ ...profile, gender: v as any })} />
              </>
            ) : (
              <View>
                <View style={styles.infoRow}>
                  <Ionicons name="person" size={18} color={COLORS.textTertiary} />
                  <Text style={styles.infoText}>{profile.age} years old • {profile.gender}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="information-circle" size={18} color={COLORS.textTertiary} />
                  <Text style={styles.infoText}>{profile.bio || 'No bio yet'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="mail" size={18} color={COLORS.textTertiary} />
                  <Text style={styles.infoText}>{profile.email}</Text>
                </View>
              </View>
            )}
          </GlassSurface>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <GlassSurface style={styles.detailsCard} intensity={25}>
            {renderSettingItem(
              'Notifications',
              'Receive alerts for nearby help',
              settings.emergencyNotifications,
              v => setSettings({ ...settings, emergencyNotifications: v })
            )}
            <View style={styles.divider} />
            {renderSettingItem(
              'Location Sharing',
              'Share location when active',
              settings.locationSharing,
              v => setSettings({ ...settings, locationSharing: v })
            )}
          </GlassSurface>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.deepBackground,
  },
  headerImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_HEIGHT,
    width: width,
    zIndex: -1,
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: -1,
  },
  scrollContent: {
    paddingTop: HEADER_HEIGHT - 60,
    paddingHorizontal: 20,
  },
  profileHeaderContent: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: COLORS.electricCyan,
  },
  avatarPlaceholder: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 40,
    color: '#fff',
    fontWeight: 'bold',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.neonViolet,
    padding: 6,
    borderRadius: 12,
  },
  userName: {
    ...TYPOGRAPHY.h2,
    color: '#fff',
    marginBottom: 4,
  },
  userHandle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.electricCyan,
    marginBottom: 20,
  },
  editProfileBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  editProfileText: {
    color: '#fff',
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
    gap: 8,
  },
  statCardWrapper: {
    flex: 1,
  },
  statCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  statGradient: {
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: '#fff',
    marginTop: 6,
    textAlign: 'center',
  },
  statTitle: {
    fontSize: 11,
    fontWeight: '500' as const,
    color: COLORS.textTertiary,
    marginTop: 4,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: '#fff',
    marginBottom: 12,
    marginLeft: 4,
  },
  detailsCard: {
    borderRadius: 20,
    padding: 0, // Using internal padding
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  infoText: {
    color: COLORS.textSecondary,
    marginLeft: 12,
    fontSize: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  settingTitle: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  settingSubtitle: {
    fontSize: 12,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginHorizontal: 20,
  },
  logoutBtn: {
    marginTop: 10,
    padding: 16,
    alignItems: 'center',
  },
  logoutText: {
    color: COLORS.error,
    fontWeight: 'bold',
  }
});