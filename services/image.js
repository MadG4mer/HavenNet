import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import ApiService from './api';

// Import FileSystem with error handling for Expo Go
let FileSystem;
try {
  FileSystem = require('expo-file-system');
} catch (error) {
  console.warn('FileSystem not available in Expo Go:', error);
  FileSystem = null;
}

class ImageService {
  constructor() {
    this.maxImageSize = 5 * 1024 * 1024; // 5MB
  }

  async requestMediaLibraryPermission() {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please allow access to your photo library in your device settings to select a profile picture.',
        );
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error requesting media library permission:', error);
      throw error;
    }
  }

  async requestCameraPermission() {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please allow camera access in your device settings to take a photo.',
        );
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      throw error;
    }
  }

  async pickImage(options = {}) {
    try {
      const hasPermission = await this.requestMediaLibraryPermission();
      if (!hasPermission) return null;

      console.log('[ImageService] Launching image library...');
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: options.aspect || [1, 1],
        quality: options.quality || 0.8,
        base64: false,
      });

      console.log('[ImageService] Picker result canceled:', result.canceled);

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        console.log('[ImageService] Selected asset URI:', asset.uri?.substring(0, 80));

        let fileInfo = { size: 0 };

        // Check file size if FileSystem is available
        if (FileSystem) {
          try {
            fileInfo = await FileSystem.getInfoAsync(asset.uri);
            if (fileInfo.size > this.maxImageSize) {
              Alert.alert('Error', 'Image size must be less than 5MB');
              return null;
            }
          } catch (fsError) {
            console.warn('[ImageService] FileSystem.getInfoAsync failed, skipping size check:', fsError.message);
          }
        }

        return {
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || `image_${Date.now()}.jpg`,
          width: asset.width,
          height: asset.height,
          fileSize: fileInfo.size,
        };
      }

      return null;
    } catch (error) {
      console.error('[ImageService] Error picking image:', error);
      throw error;
    }
  }

  async takePhoto(options = {}) {
    try {
      const hasPermission = await this.requestCameraPermission();
      if (!hasPermission) return null;

      console.log('[ImageService] Launching camera...');
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: options.aspect || [1, 1],
        quality: options.quality || 0.8,
        base64: false,
      });

      console.log('[ImageService] Camera result canceled:', result.canceled);

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        console.log('[ImageService] Captured photo URI:', asset.uri?.substring(0, 80));

        let fileInfo = { size: 0 };

        // Check file size if FileSystem is available
        if (FileSystem) {
          try {
            fileInfo = await FileSystem.getInfoAsync(asset.uri);
            if (fileInfo.size > this.maxImageSize) {
              Alert.alert('Error', 'Image size must be less than 5MB');
              return null;
            }
          } catch (fsError) {
            console.warn('[ImageService] FileSystem.getInfoAsync failed, skipping size check:', fsError.message);
          }
        }

        return {
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || `photo_${Date.now()}.jpg`,
          width: asset.width,
          height: asset.height,
          fileSize: fileInfo.size,
        };
      }

      return null;
    } catch (error) {
      console.error('[ImageService] Error taking photo:', error);
      throw error;
    }
  }

  async uploadImage(imageData, uploadType = 'profile') {
    try {
      const formData = new FormData();

      formData.append('image', {
        uri: imageData.uri,
        type: imageData.type,
        name: imageData.name,
      });

      formData.append('uploadType', uploadType);

      const url = `${ApiService.baseURL}/upload/image`;
      const token = await ApiService.getAuthToken();

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        let errorMessage = 'Upload failed';

        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } else {
          const text = await response.text();
          errorMessage = text || errorMessage;
        }

        throw new Error(errorMessage);
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const result = await response.json();
        return result.data.imageUrl;
      } else {
        throw new Error('Invalid response format from server');
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  }

  async uploadProfileImage(imageData) {
    const baseURL = ApiService.getBaseURL ? ApiService.getBaseURL() : ApiService.baseURL;
    const url = `${baseURL}/upload/profile-picture`;
    let fileUri = imageData.uri;

    // Fix Android content:// URI (VERY IMPORTANT)
    if (fileUri.startsWith('content://') && FileSystem) {
      const newPath = FileSystem.cacheDirectory + `upload_${Date.now()}.jpg`;
      await FileSystem.copyAsync({
        from: fileUri,
        to: newPath,
      });
      fileUri = newPath;
    }

    const file = {
      uri: fileUri,
      type: 'image/jpeg',
      name: `profile_${Date.now()}.jpg`,
    };

    const UPLOAD_TIMEOUT_MS = 30000;
    const formData = new FormData();
    formData.append('image', file);

    const token = await ApiService.getAuthToken();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

    console.log('[Upload] Sending profile picture to:', url, '| uri:', file.uri?.substring(0, 50) + '...', '| type:', file.type, '| name:', file.name);

    try {
      const response = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
          // Do NOT set Content-Type – fetch must set multipart/form-data with boundary for FormData
        },
        body: formData,
      });

      clearTimeout(timeoutId);
      console.log('[Upload] Response received:', response.status, response.statusText);

      const contentType = response.headers.get('content-type');
      const data = contentType && contentType.includes('application/json')
        ? await response.json()
        : { message: await response.text() };

      if (!response.ok) {
        const msg = data.message || data.error || 'Failed to update profile picture';
        console.log('[Upload] Error response body:', data);
        throw new Error(msg);
      }

      const imageUrl = data?.data?.imageUrl;
      if (!imageUrl) {
        console.log('[Upload] Missing imageUrl in response:', data);
        throw new Error('Invalid response from server');
      }
      return imageUrl;
    } catch (error) {
      const reason = error.name + ': ' + (error.message || String(error));
      console.error('[Upload] Profile image failed:', reason);
      if (error.name === 'AbortError') {
        throw new Error('Upload timed out. Check your connection and try again.');
      }
      if (
        error.message === 'Network request failed' ||
        String(error.message).includes('Network request failed') ||
        (error.name === 'TypeError' && String(error.message).toLowerCase().includes('network'))
      ) {
        throw new Error(
          'Cannot reach server. Set EXPO_PUBLIC_API_BASE_URL=http://YOUR_PC_IP:3000/api in .env, restart Expo, same WiFi.'
        );
      }
      throw error;
    }
  }

  async uploadRequestAttachment(imageData) {
    try {
      const imageUrl = await this.uploadImage(imageData, 'request');
      return imageUrl;
    } catch (error) {
      console.error('Error uploading request attachment:', error);
      throw error;
    }
  }

  showImagePickerOptions(onImageSelected) {
    Alert.alert(
      'Select Image',
      'Choose how you want to select an image',
      [
        {
          text: 'Camera',
          onPress: async () => {
            try {
              const image = await this.takePhoto();
              if (image) {
                onImageSelected(image);
              }
            } catch (error) {
              console.error('[ImageService] Camera flow error:', error);
              Alert.alert('Error', error.message || 'Failed to take photo');
            }
          },
        },
        {
          text: 'Gallery',
          onPress: async () => {
            try {
              const image = await this.pickImage();
              if (image) {
                onImageSelected(image);
              }
            } catch (error) {
              console.error('[ImageService] Gallery flow error:', error);
              Alert.alert('Error', error.message || 'Failed to pick image');
            }
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  }

  async compressImage(uri, quality = 0.8) {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality,
        base64: false,
      });

      return result;
    } catch (error) {
      console.error('Error compressing image:', error);
      throw error;
    }
  }

  async resizeImage(uri, width, height) {
    try {
      // This would require additional library like expo-image-manipulator
      // For now, we'll use the ImagePicker quality setting
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [width, height],
        quality: 0.8,
      });

      return result;
    } catch (error) {
      console.error('Error resizing image:', error);
      throw error;
    }
  }
}

export default new ImageService();