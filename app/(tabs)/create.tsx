import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  Image,
  TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Slider from '@react-native-community/slider';
import { useAuth } from '@/contexts/AuthContext';
import ApiService from '@/services/api';
import LocationService from '@/services/location';
import ImageService from '@/services/image';
import { COLORS, METRICS, TYPOGRAPHY } from '@/constants/Theme';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { GlassInput } from '@/components/ui/GlassInput';
import { LiquidButton } from '@/components/ui/LiquidButton';
import Animated, { FadeInDown } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

export default function CreateRequestScreen() {
  const { user } = useAuth();
  const [requestType, setRequestType] = useState<'emergency' | 'help' | 'social'>('help');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [radius, setRadius] = useState(5);
  const [maxRecipients, setMaxRecipients] = useState(10);
  const [maxAcceptors, setMaxAcceptors] = useState(3);
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{ latitude: number, longitude: number } | null>(null);

  React.useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      const currentLocation = await LocationService.getCurrentLocation();
      if (currentLocation) setLocation(currentLocation);
      else Alert.alert('Error', 'Could not get location');
    } catch (error) { console.error(error); }
  };

  const handleImagePicker = async () => {
    ImageService.showImagePickerOptions(async (imageData: any) => {
      if (imageData) {
        try {
          const imageUrl = await ImageService.uploadImage(imageData, 'request');
          if (imageUrl) setAttachments(prev => [...prev, imageUrl]);
        } catch (error) { Alert.alert('Error', 'Failed to upload'); }
      }
    });
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) return Alert.alert('Error', 'Fill all fields');
    if (!location) return Alert.alert('Error', 'Location required');

    setLoading(true);
    try {
      const requestData = {
        type: requestType,
        title,
        description,
        coordinates: [location.longitude, location.latitude],
        address: 'Unknown address',
        radius,
        maxAcceptors,
        filters: { ageRange: { min: 18, max: 65 }, genderFilter, maxRecipients },
        attachments,
      };

      const newRequest = await ApiService.createRequest(requestData);
      if (newRequest) {
        Alert.alert('Success', 'Request Sent!', [{ text: 'OK', onPress: resetForm }]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitle(''); setDescription(''); setAttachments([]);
    setRadius(5); setMaxRecipients(10); setMaxAcceptors(3);
    setGenderFilter('all');
  };

  const renderTypeOption = (type: string, icon: string, label: string, color: string) => (
    <TouchableOpacity
      style={[styles.typeOption, requestType === type && { borderColor: color, backgroundColor: color + '20' }]}
      onPress={() => setRequestType(type as any)}
    >
      <Ionicons name={icon as any} size={24} color={requestType === type ? color : COLORS.textTertiary} />
      <Text style={[styles.typeLabel, requestType === type && { color }]}>{label}</Text>
    </TouchableOpacity>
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

      <View style={styles.orb1} />
      <View style={styles.orb2} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Create Request</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(600).springify()}>

          <Text style={styles.sectionTitle}>I need...</Text>
          <View style={styles.typeRow}>
            {renderTypeOption('emergency', 'warning', 'Emergency', COLORS.error)}
            {renderTypeOption('help', 'hand-left', 'Help', COLORS.warning)}
            {renderTypeOption('social', 'people', 'Company', COLORS.success)}
          </View>

          <GlassSurface style={styles.card} intensity={30}>
            <GlassInput
              label="Title"
              value={title}
              onChangeText={setTitle}
              placeholder="Briefly describe what you need"
              icon="text-outline"
            />

            <Text style={styles.label}>Description</Text>
            <View style={styles.textAreaContainer}>
              <TextInput
                style={styles.textArea}
                value={description}
                onChangeText={setDescription}
                placeholder="Add more details..."
                placeholderTextColor={COLORS.textTertiary}
                multiline
              />
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Attachments</Text>
              <TouchableOpacity onPress={handleImagePicker}>
                <Ionicons name="camera" size={24} color={COLORS.electricCyan} />
              </TouchableOpacity>
            </View>
            <ScrollView horizontal style={{ marginBottom: 16 }}>
              {attachments.map((uri, i) => (
                <Image key={i} source={{ uri }} style={styles.thumb} />
              ))}
            </ScrollView>
          </GlassSurface>

          <Text style={styles.sectionTitle}>Settings</Text>
          <GlassSurface style={styles.card} intensity={30}>
            <View style={styles.sliderRow}>
              <Text style={styles.sliderLabel}>Radius: {radius} km</Text>
              <Slider
                style={{ width: '100%', height: 40 }}
                minimumValue={1} maximumValue={20} step={1}
                value={radius} onValueChange={setRadius}
                minimumTrackTintColor={COLORS.electricCyan}
                maximumTrackTintColor={COLORS.glassBorder}
                thumbTintColor={COLORS.electricCyan}
              />
            </View>
            <View style={styles.sliderRow}>
              <Text style={styles.sliderLabel}>Max Helpers: {maxAcceptors}</Text>
              <Slider
                style={{ width: '100%', height: 40 }}
                minimumValue={1} maximumValue={10} step={1}
                value={maxAcceptors} onValueChange={setMaxAcceptors}
                minimumTrackTintColor={COLORS.neonViolet}
                maximumTrackTintColor={COLORS.glassBorder}
                thumbTintColor={COLORS.neonViolet}
              />
            </View>
          </GlassSurface>

          <LiquidButton
            title="Send Request"
            onPress={handleSubmit}
            loading={loading}
            style={{ marginTop: 20, marginBottom: 50 }}
          />

        </Animated.View>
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
  },
  content: {
    padding: 20,
    paddingTop: 0,
    paddingBottom: 120,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: '#fff',
    marginBottom: 16,
    marginLeft: 4,
  },
  typeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  typeOption: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 8,
    color: COLORS.textTertiary,
  },
  card: {
    borderRadius: 20,
    marginBottom: 24,
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: 8,
    fontWeight: '600',
  },
  textAreaContainer: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    height: 120,
    marginBottom: 16,
  },
  textArea: {
    color: '#fff',
    flex: 1,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  sliderRow: {
    marginBottom: 16,
  },
  sliderLabel: {
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  orb1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: COLORS.neonViolet,
    opacity: 0.1,
    top: -50,
    left: -50,
  },
  orb2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.electricCyan,
    opacity: 0.1,
    bottom: 50,
    right: -50,
  }
});