import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import ApiService from './api';

const LOCATION_TASK_NAME = 'background-location-task';

class BackgroundLocationService {
  constructor() {
    this.isTracking = false;
  }

  async initialize() {
    // Request background location permissions
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
      console.warn('Foreground location permission denied');
      return false;
    }

    const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
    if (backgroundStatus !== 'granted') {
      console.warn('Background location permission denied');
      return false;
    }

    // Define the background task
    TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
      if (error) {
        console.error('Background location task error:', error);
        return;
      }

      if (data) {
        const { locations } = data;
        if (locations && locations.length > 0) {
          const location = locations[0];
          await this.handleLocationUpdate(location);
        }
      }
    });

    return true;
  }

  async handleLocationUpdate(location) {
    try {
      // Update location in backend
      await ApiService.updateLocation({
        coordinates: [location.coords.longitude, location.coords.latitude],
        address: 'Current Location'
      });

      console.log('Background location updated:', location.coords);
    } catch (error) {
      console.error('Failed to update background location:', error);
    }
  }

  async startTracking() {
    if (this.isTracking) return;

    try {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 30000, // Update every 30 seconds
        distanceInterval: 100, // Or when moved 100 meters
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'HelpMate Location',
          notificationBody: 'Tracking your location for nearby requests',
          notificationColor: '#667eea',
        },
      });

      this.isTracking = true;
      console.log('Background location tracking started');
    } catch (error) {
      console.error('Failed to start background location tracking:', error);
    }
  }

  async stopTracking() {
    if (!this.isTracking) return;

    try {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      this.isTracking = false;
      console.log('Background location tracking stopped');
    } catch (error) {
      console.error('Failed to stop background location tracking:', error);
    }
  }

  getTrackingStatus() {
    return this.isTracking;
  }
}

export default new BackgroundLocationService();