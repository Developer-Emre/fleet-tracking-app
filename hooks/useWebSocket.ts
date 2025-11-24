'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import websocketService from '@/services/websocketService';
import { useAuth } from '@/contexts/AuthContext';

// Custom WebSocket Hook - Backend dokümanına göre
export function useWebSocket() {
  const { user, token } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const isInitialized = useRef(false);

  useEffect(() => {
    if (token && !isInitialized.current) {
      // Connection status callback
      websocketService.setConnectionChangeCallback(setIsConnected);
      
      // Connect with JWT token - Backend expects this format
      websocketService.connect(token, process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000');
      isInitialized.current = true;

      // Backend otomatik olarak role-based room'lara ekliyor
      // role:admin, user:userId şeklinde
      if (user) {
        websocketService.joinRoleBasedRooms(user);
      }
    }

    return () => {
      if (isInitialized.current) {
        websocketService.disconnect();
        isInitialized.current = false;
      }
    };
  }, [token, user]);

  const subscribeToOperation = useCallback((operationId: string) => {
    websocketService.subscribeToOperation(operationId);
  }, []);

  const unsubscribeFromOperation = useCallback((operationId: string) => {
    websocketService.unsubscribeFromOperation(operationId);
  }, []);

  const subscribeToVehicle = useCallback((vehicleId: string) => {
    websocketService.subscribeToVehicle(vehicleId);
  }, []);

  const unsubscribeFromVehicle = useCallback((vehicleId: string) => {
    websocketService.unsubscribeFromVehicle(vehicleId);
  }, []);

  const on = useCallback((event: string, handler: (...args: unknown[]) => void) => {
    websocketService.on(event, handler);
  }, []);

  const off = useCallback((event: string, handler?: (...args: unknown[]) => void) => {
    websocketService.off(event, handler);
  }, []);

  const emit = useCallback((event: string, data?: unknown) => {
    websocketService.emit(event, data);
  }, []);

  return {
    socket: websocketService,
    isConnected,
    subscribeToOperation,
    unsubscribeFromOperation,
    subscribeToVehicle,
    unsubscribeFromVehicle,
    on,
    off,
    emit
  };
}