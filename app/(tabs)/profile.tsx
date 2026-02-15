import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
  Dimensions,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/contexts/AuthContext';
import ApiService from '@/services/api';
import ImageService from '@/services/image';

const { width } = Dimensions.get('window');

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
  const [saving, setSaving] = useState(false);
  const [profilePhotoUploading, setProfilePhotoUploading] = useState(false);
  const [settings, setSettings] = useState({
    emergencyNotifications: true,
    helpNotifications: true,
    socialNotifications: false,
    locationSharing: true,
    showAge: true,
    showGender: true,
  });

  const [stats, setStats] = useState({
    requestsSent: 0,
    requestsAccepted: 0,
    helpfulRating: 0,
    responseTime: '0 min',
  });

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
        location: userProfile.location
          ? (userProfile.location.address || (userProfile.location.city || userProfile.location.state ? `${userProfile.location.city || ''}, ${userProfile.location.state || ''}`.replace(/^, |, $/g, '') : '') || '')
          : '',
        profileImage: userProfile.profileImage || '',
      });

      if (userProfile.settings) {
        setSettings({
          emergencyNotifications: userProfile.settings.emergencyNotifications ?? true,
          helpNotifications: userProfile.settings.helpNotifications ?? true,
          socialNotifications: userProfile.settings.socialNotifications ?? false,
          locationSharing: userProfile.settings.locationSharing ?? true,
          showAge: userProfile.settings.showAge ?? true,
          showGender: userProfile.settings.showGender ?? true,
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      Alert.alert('Error', 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const loadUserStats = async () => {
    try {
      const response = await ApiService.getUserStats();
      const userStats = response?.data?.stats || {};
      setStats({
        requestsSent: userStats.requestsCreated || 0,
        requestsAccepted: userStats.requestsAccepted || 0,
        helpfulRating: userStats.averageRating || 0,
        responseTime: userStats.averageResponseTime ? `${userStats.averageResponseTime} min` : '0 min',
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleSave = async () => {
    if (!profile.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    setSaving(true);
    try {
      const updateData = {
        name: profile.name,
        age: profile.age,
        gender: profile.gender,
        bio: profile.bio,
        phone: profile.phone,
        location: profile.location,
      };

      const settingsData = {
        ...settings
      };

      await ApiService.updateUserProfile(updateData);
      await ApiService.updateUserSettings(settingsData);
      
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully!');
      loadProfile(); // Reload to ensure sync
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleImagePicker = async () => {
    ImageService.showImagePickerOptions(async (imageData: any) => {
      try {
        setProfilePhotoUploading(true);
        const imageUrl = await ImageService.uploadProfileImage(imageData);
        setProfile(prev => ({ ...prev, profileImage: imageUrl }));
        Alert.alert('Success', 'Profile photo updated successfully!');
        loadProfile();
      } catch (error) {
        console.error('Error uploading profile image:', error);
        const message = error?.message || 'Failed to update profile photo. Please try again.';
        Alert.alert('Upload failed', message);
      } finally {
        setProfilePhotoUploading(false);
      }
    });
  };

  const renderEditableField = (
    label: string,
    value: string | number,
    field: keyof UserProfile,
    keyboardType: any = 'default'
  ) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {isEditing ? (
        <TextInput
          style={styles.fieldInput}
          value={value.toString()}
          onChangeText={(text) =>
            setProfile(prev => ({ ...prev, [field]: keyboardType === 'numeric' ? parseInt(text) || 0 : text }))
          }
          keyboardType={keyboardType}
        />
      ) : (
        <Text style={styles.fieldValue}>{value}</Text>
      )}
    </View>
  );

  const renderStatCard = (title: string, value: string | number, icon: string) => (
    <View style={styles.statCard}>
      <Ionicons name={icon as any} size={24} color="#667eea" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
    </View>
  );

  const renderSettingToggle = (
    title: string,
    subtitle: string,
    value: boolean,
    onToggle: (value: boolean) => void
  ) => (
    <View style={styles.settingItem}>
      <View style={styles.settingInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: '#E5E5EA', true: '#667eea' }}
        thumbColor={value ? 'white' : '#f4f3f4'}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.profilePhotoContainer}
            onPress={handleImagePicker}
            disabled={profilePhotoUploading}
          >
            <View style={styles.profilePhoto}>
              {profile.profileImage ? (
                <Image
                  source={{ uri: profile.profileImage }}
                  style={styles.profilePhotoImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.profilePhotoText}>{profile.name ? profile.name.charAt(0) : '?'}</Text>
              )}
            </View>
            <View style={styles.editPhotoOverlay}>
              {profilePhotoUploading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Ionicons name="camera" size={20} color="white" />
              )}
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{profile.name}</Text>
          <Text style={styles.userInfo}>
            {profile.age} years old • {profile.gender} • {profile.location}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.editButton, saving && styles.editButtonDisabled]}
          onPress={isEditing ? handleSave : () => setIsEditing(true)}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Ionicons name={isEditing ? 'checkmark' : 'pencil'} size={20} color="white" />
          )}
          <Text style={styles.editButtonText}>
            {saving ? 'Saving...' : isEditing ? 'Save' : 'Edit'}
          </Text>
        </TouchableOpacity>
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#667eea" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity Stats</Text>
          <View style={styles.statsContainer}>
            {renderStatCard('Requests Sent', stats.requestsSent, 'send')}
            {renderStatCard('Requests Accepted', stats.requestsAccepted, 'hand-left')}
            {renderStatCard('Rating', `${stats.helpfulRating}/5`, 'star')}
            {renderStatCard('Avg Response', stats.responseTime, 'time')}
          </View>
        </View>

        {/* Profile Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile Information</Text>
          <View style={styles.profileCard}>
            {renderEditableField('Full Name', profile.name, 'name')}
            {renderEditableField('Age', profile.age, 'age', 'numeric')}
            {renderEditableField('Bio', profile.bio, 'bio')}
            {renderEditableField('Phone', profile.phone, 'phone', 'phone-pad')}
            {renderEditableField('Email', profile.email, 'email', 'email-address')}
            {renderEditableField('Location', profile.location, 'location')}
          </View>
        </View>

        {/* Notification Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notification Settings</Text>
          <View style={styles.settingsCard}>
            {renderSettingToggle(
              'Emergency Notifications',
              'Get notified about emergency requests nearby',
              settings.emergencyNotifications,
              (value) => setSettings(prev => ({ ...prev, emergencyNotifications: value }))
            )}
            {renderSettingToggle(
              'Help Notifications',
              'Get notified about help requests nearby',
              settings.helpNotifications,
              (value) => setSettings(prev => ({ ...prev, helpNotifications: value }))
            )}
            {renderSettingToggle(
              'Social Notifications',
              'Get notified about social activity requests',
              settings.socialNotifications,
              (value) => setSettings(prev => ({ ...prev, socialNotifications: value }))
            )}
          </View>
        </View>

        {/* Privacy Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy Settings</Text>
          <View style={styles.settingsCard}>
            {renderSettingToggle(
              'Location Sharing',
              'Share your location with accepted connections',
              settings.locationSharing,
              (value) => setSettings(prev => ({ ...prev, locationSharing: value }))
            )}
            {renderSettingToggle(
              'Show Age',
              'Display your age to other users',
              settings.showAge,
              (value) => setSettings(prev => ({ ...prev, showAge: value }))
            )}
            {renderSettingToggle(
              'Show Gender',
              'Display your gender to other users',
              settings.showGender,
              (value) => setSettings(prev => ({ ...prev, showGender: value }))
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="help-circle" size={24} color="#667eea" />
            <Text style={styles.actionButtonText}>Help & Support</Text>
            <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="shield" size={24} color="#667eea" />
            <Text style={styles.actionButtonText}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.dangerButton]}
            onPress={() => {
              Alert.alert(
                'Sign Out',
                'Are you sure you want to sign out?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Sign Out', 
                    style: 'destructive',
                    onPress: logout
                  }
                ]
              );
            }}
          >
            <Ionicons name="log-out" size={24} color="#FF3B30" />
            <Text style={[styles.actionButtonText, { color: '#FF3B30' }]}>Sign Out</Text>
            <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
          </TouchableOpacity>
        </View>
      </ScrollView>
      )}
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
    paddingBottom: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerContent: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profilePhotoContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profilePhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  profilePhotoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'white',
  },
  profilePhotoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  editPhotoOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 15,
    padding: 6,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  userInfo: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  editButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 8,
  },
  statTitle: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 4,
  },
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 8,
  },
  fieldValue: {
    fontSize: 16,
    color: '#1C1C1E',
  },
  fieldInput: {
    fontSize: 16,
    color: '#1C1C1E',
    borderBottomWidth: 1,
    borderBottomColor: '#667eea',
    paddingVertical: 4,
  },
  settingsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
  },
  actionButton: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dangerButton: {
    marginTop: 20,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    flex: 1,
    marginLeft: 16,
  },
  editButtonDisabled: {
    opacity: 0.6,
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
});