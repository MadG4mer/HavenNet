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

  async requestPermissions() {
    try {
      const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
      const { status: mediaLibraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (cameraStatus !== 'granted' || mediaLibraryStatus !== 'granted') {
        throw new Error('Camera and media library permissions are required');
      }

      return true;
    } catch (error) {
      console.error('Error requesting image permissions:', error);
      throw error;
    }
  }

  async pickImage(options = {}) {
    try {
      await this.requestPermissions();

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: options.aspect || [1, 1],
        quality: options.quality || 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        let fileInfo = { size: 0 };
        
        // Check file size if FileSystem is available
        if (FileSystem) {
          fileInfo = await FileSystem.getInfoAsync(asset.uri);
          if (fileInfo.size > this.maxImageSize) {
            Alert.alert('Error', 'Image size must be less than 5MB');
            return null;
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
      console.error('Error picking image:', error);
      throw error;
    }
  }

  async takePhoto(options = {}) {
    try {
      await this.requestPermissions();

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: options.aspect || [1, 1],
        quality: options.quality || 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        let fileInfo = { size: 0 };
        
        // Check file size if FileSystem is available
        if (FileSystem) {
          fileInfo = await FileSystem.getInfoAsync(asset.uri);
          if (fileInfo.size > this.maxImageSize) {
            Alert.alert('Error', 'Image size must be less than 5MB');
            return null;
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
      console.error('Error taking photo:', error);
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
    try {
      const imageUrl = await this.uploadImage(imageData, 'profile');
      
      // Update user profile with new image
      await ApiService.updateUserProfile({ profileImage: imageUrl });
      
      return imageUrl;
    } catch (error) {
      console.error('Error uploading profile image:', error);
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
              Alert.alert('Error', 'Failed to take photo');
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
              Alert.alert('Error', 'Failed to pick image');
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