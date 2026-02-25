import React, { createContext, useContext, useReducer, useEffect } from 'react';
import ApiService from '../services/api';
import SocketService from '../services/socket';
import LocationService from '../services/location';
import BackgroundLocationService from '../services/backgroundLocationService';

const AuthContext = createContext();

const authReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_USER':
      return { ...state, user: action.payload, isAuthenticated: !!action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    case 'LOGOUT':
      return { ...state, user: null, isAuthenticated: false, error: null };
    default:
      return state;
  }
};

const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  useEffect(() => {
    if (state.user) {
      SocketService.connect(state.user._id);
      initializeServices();
    } else {
      SocketService.disconnect();
      LocationService.stopLocationTracking();
      BackgroundLocationService.stopTracking();
    }
  }, [state.user]);

  const initializeServices = async () => {
    try {
      // Start location tracking if user has enabled location sharing
      if (state.user?.settings?.locationSharing) {
        await LocationService.startLocationTracking();
        // Start background location tracking for continuous updates
        await BackgroundLocationService.startTracking();
      }
    } catch (error) {
      console.error('Error initializing services:', error);
    }
  };

  const checkAuthStatus = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      console.log('[AuthContext] Checking auth status...');
      
      // Set a timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Auth check timeout')), 8000)
      );
      
      const token = await Promise.race([
        ApiService.getAuthToken(),
        timeoutPromise
      ]);
      
      if (token) {
        console.log('[AuthContext] Token found, fetching user data...');
        const response = await ApiService.getCurrentUser();
        dispatch({ type: 'SET_USER', payload: response.data.user });
        console.log('[AuthContext] User authenticated:', response.data.user.name);
      } else {
        console.log('[AuthContext] No token found - user not authenticated');
      }
    } catch (error) {
      console.error('[AuthContext] Auth check failed:', error.message || error);
      await ApiService.removeAuthToken();
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
      console.log('[AuthContext] Auth check complete');
    }
  };

  const login = async (email, password) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });

      const response = await ApiService.login({ email, password });
      dispatch({ type: 'SET_USER', payload: response.data.user });
      
      return { success: true };
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      return { success: false, error: error.message };
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const register = async (userData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });

      const response = await ApiService.register(userData);
      
      if (response.token) {
        dispatch({ type: 'SET_USER', payload: response.data.user });
      }
      
      return { success: true };
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      return { success: false, error: error.message };
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const logout = async () => {
    try {
      await ApiService.logout();
      SocketService.disconnect();
      dispatch({ type: 'LOGOUT' });
    } catch (error) {
      console.error('Logout error:', error);
      // Force logout even if API call fails
      dispatch({ type: 'LOGOUT' });
    }
  };

  const updateUser = (userData) => {
    dispatch({ type: 'SET_USER', payload: userData });
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    updateUser,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};