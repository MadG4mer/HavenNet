import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  Dimensions,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Slider from '@react-native-community/slider';
import { useAuth } from '../../contexts/AuthContext';
import ApiService from '../../services/api';
import LocationService from '../../services/location';
import ImageService from '../../services/image';

const { width } = Dimensions.get('window');

export default function CreateRequestScreen() {
  const { user } = useAuth();
  const [requestType, setRequestType] = useState<'emergency' | 'help' | 'social'>('help');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [radius, setRadius] = useState(5);
  const [maxRecipients, setMaxRecipients] = useState(10);
  const [maxAcceptors, setMaxAcceptors] = useState(3);
  const [ageRange, setAgeRange] = useState({ min: 18, max: 65 });
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{latitude: number, longitude: number} | null>(null);

  React.useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      const currentLocation = await LocationService.getCurrentLocation();
      if (currentLocation) {
        setLocation({
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        });
      } else {
        Alert.alert('Error', 'Could not get your location');
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Could not get your location');
    }
  };

  const requestTypes = [
    { type: 'emergency', label: 'Emergency', icon: 'warning', color: '#FF3B30' },
    { type: 'help', label: 'Help Needed', icon: 'hand-left', color: '#FF9500' },
    { type: 'social', label: 'Social', icon: 'people', color: '#34C759' },
  ];

  const genderOptions = [
    { value: 'all', label: 'All', icon: 'people' },
    { value: 'male', label: 'Male', icon: 'man' },
    { value: 'female', label: 'Female', icon: 'woman' },
  ];

  const handleImagePicker = async () => {
    try {
      ImageService.showImagePickerOptions(async (imageData: any) => {
        if (imageData) {
          try {
            const imageUrl = await ImageService.uploadImage(imageData, 'request');
            if (imageUrl) {
              setAttachments(prev => [...prev, imageUrl]);
              Alert.alert('Success', 'Image attached successfully!');
            }
          } catch (error) {
            console.error('Upload error:', error);
            Alert.alert('Error', 'Failed to upload image');
          }
        }
      });
    } catch (error) {
      console.error('Error selecting image:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const handleSubmit = async () => {
    if (title.trim().length < 5) {
      Alert.alert('Error', 'Title must be at least 5 characters long.');
      return;
    }

    if (description.trim().length < 10) {
      Alert.alert('Error', 'Description must be at least 10 characters long.');
      return;
    }

    if (!title.trim() || !description.trim()) {
      Alert.alert('Error', 'Please fill in title and description.');
      return;
    }

    if (!location) {
      Alert.alert('Error', 'Location is required to create a request');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'You must be logged in to create a request');
      return;
    }

    // Prompt for address if not available (for demo, use a placeholder)
    let address = 'Unknown address';
    // If you have a way to get address from location, use it here

    setLoading(true);

    try {
      const requestData = {
        type: requestType,
        title,
        description,
        coordinates: [location.longitude, location.latitude],
        address,
        radius, // radius in km, backend expects 1-50
        maxAcceptors,
        filters: {
          ageRange,
          genderFilter: genderFilter === 'all' ? 'all' : genderFilter,
          maxRecipients,
        },
        attachments: attachments.length > 0 ? attachments : [],
      };

      const newRequest = await ApiService.createRequest(requestData);

      if (newRequest) {
        Alert.alert(
          'Request Created',
          `Your ${requestType} request has been sent to nearby users!`,
          [{ text: 'OK', onPress: () => resetForm() }]
        );
      }
    } catch (error) {
      console.error('Error creating request:', error);
      Alert.alert('Error', 'Failed to create request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setAttachments([]);
    setRadius(5);
    setMaxRecipients(10);
    setMaxAcceptors(3);
    setAgeRange({ min: 18, max: 65 });
    setGenderFilter('all');
  };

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
          <Text style={styles.headerTitle}>Create Request</Text>
          <Text style={styles.headerSubtitle}>Connect with nearby people</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Request Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Request Type</Text>
          <View style={styles.typeSelector}>
            {requestTypes.map((type) => (
              <TouchableOpacity
                key={type.type}
                style={[
                  styles.typeOption,
                  requestType === type.type && {
                    backgroundColor: type.color,
                    borderColor: type.color,
                  },
                ]}
                onPress={() => setRequestType(type.type as any)}
              >
                <Ionicons
                  name={type.icon as any}
                  size={24}
                  color={requestType === type.type ? 'white' : type.color}
                />
                <Text
                  style={[
                    styles.typeLabel,
                    requestType === type.type && { color: 'white' },
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Title and Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Request Details</Text>
          <TextInput
            style={styles.titleInput}
            placeholder="Request title"
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />
          <TextInput
            style={styles.descriptionInput}
            placeholder="Describe your request in detail"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            maxLength={500}
          />
        </View>

        {/* Media Attachments */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Attachments (Optional)</Text>
          <View style={styles.attachmentButtons}>
            <TouchableOpacity style={styles.attachmentButton} onPress={handleImagePicker}>
              <Ionicons name="image" size={24} color="#667eea" />
              <Text style={styles.attachmentButtonText}>Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.attachmentButton}>
              <Ionicons name="mic" size={24} color="#667eea" />
              <Text style={styles.attachmentButtonText}>Voice</Text>
            </TouchableOpacity>
          </View>
          
          {/* Show attached images */}
          {attachments.length > 0 && (
            <View style={styles.attachmentPreview}>
              <Text style={styles.attachmentPreviewLabel}>Attached Images:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {attachments.map((uri, index) => (
                  <View key={index} style={styles.attachmentItem}>
                    <Image source={{ uri }} style={styles.attachmentImage} />
                    <TouchableOpacity
                      style={styles.removeAttachment}
                      onPress={() => setAttachments(prev => prev.filter((_, i) => i !== index))}
                    >
                      <Ionicons name="close-circle" size={24} color="#FF3B30" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Filters */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Filters & Preferences</Text>

          {/* Radius */}
          <View style={styles.filterItem}>
            <Text style={styles.filterLabel}>Search Radius: {radius} km</Text>
            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={20}
              value={radius}
              onValueChange={setRadius}
              step={1}
              minimumTrackTintColor="#667eea"
              maximumTrackTintColor="#E5E5EA"
            />
          </View>

          {/* Max Recipients */}
          <View style={styles.filterItem}>
            <Text style={styles.filterLabel}>Max Recipients: {maxRecipients}</Text>
            <Slider
              style={styles.slider}
              minimumValue={5}
              maximumValue={50}
              value={maxRecipients}
              onValueChange={setMaxRecipients}
              step={5}
              minimumTrackTintColor="#667eea"
              maximumTrackTintColor="#E5E5EA"
            />
          </View>

          {/* Max Acceptors */}
          <View style={styles.filterItem}>
            <Text style={styles.filterLabel}>Max Acceptors: {maxAcceptors}</Text>
            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={10}
              value={maxAcceptors}
              onValueChange={setMaxAcceptors}
              step={1}
              minimumTrackTintColor="#667eea"
              maximumTrackTintColor="#E5E5EA"
            />
          </View>

          {/* Gender Filter */}
          <View style={styles.filterItem}>
            <Text style={styles.filterLabel}>Gender Preference</Text>
            <View style={styles.genderSelector}>
              {genderOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.genderOption,
                    genderFilter === option.value && styles.selectedGenderOption,
                  ]}
                  onPress={() => setGenderFilter(option.value as any)}
                >
                  <Ionicons
                    name={option.icon as any}
                    size={20}
                    color={genderFilter === option.value ? 'white' : '#667eea'}
                  />
                  <Text
                    style={[
                      styles.genderLabel,
                      genderFilter === option.value && { color: 'white' },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Submit Button */}
        <View style={styles.submitContainer}>
          <TouchableOpacity 
            style={[styles.submitButton, loading && styles.submitButtonDisabled]} 
            onPress={handleSubmit}
            disabled={loading}
          >
            <LinearGradient
              colors={loading ? ['#999', '#666'] : ['#667eea', '#764ba2']}
              style={styles.submitGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {loading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Ionicons name="send" size={24} color="white" />
              )}
              <Text style={styles.submitButtonText}>
                {loading ? 'Creating...' : 'Send Request'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  typeOption: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 8,
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  typeLabel: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  titleInput: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 12,
  },
  descriptionInput: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    height: 100,
    textAlignVertical: 'top',
  },
  attachmentButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  attachmentButton: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  attachmentButtonText: {
    marginTop: 8,
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
  },
  filterItem: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  genderSelector: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  genderOption: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  selectedGenderOption: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  genderLabel: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
  },
  submitContainer: {
    paddingVertical: 24,
  },
  submitButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  submitGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  attachmentPreview: {
    marginTop: 16,
  },
  attachmentPreviewLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  attachmentItem: {
    marginRight: 12,
    position: 'relative',
  },
  attachmentImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#F2F2F7',
  },
  removeAttachment: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'white',
    borderRadius: 12,
  },
});