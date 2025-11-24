'use client';

import React, { createContext, useContext, useEffect, useCallback } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import toast from 'react-hot-toast';

interface WebSocketContextType {
  isConnected: boolean;
  subscribeToOperation: (operationId: string) => void;
  unsubscribeFromOperation: (operationId: string) => void;
  subscribeToVehicle: (vehicleId: string) => void;
  unsubscribeFromVehicle: (vehicleId: string) => void;
  emit: (event: string, data?: unknown) => void;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

interface WebSocketProviderProps {
  children: React.ReactNode;
}

export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const {
    isConnected,
    subscribeToOperation,
    unsubscribeFromOperation,
    subscribeToVehicle,
    unsubscribeFromVehicle,
    on,
    off,
    emit
  } = useWebSocket();

  // Vehicle update handlers - Backend exact event names
  const handleVehicleLocation = useCallback((data: { vehicleId: string; location: { lat: number; lng: number; speed?: number; heading?: number } }) => {
    console.log('🚐 Vehicle location updated:', data);
  }, []);

  // Passenger handlers - Backend exact event names
  const handlePassengerCheckIn = useCallback((data: { pax_id: string; name: string; operationId: string; checked_in_at: string }) => {
    toast.success(`✅ ${data.name} check-in yaptı!`, {
      duration: 3000,
      position: 'top-right'
    });
  }, []);

  // Operation handlers - Backend exact event names
  const handleOperationUpdate = useCallback((data: { operationId: string; checked_in_count: number; total_pax: number; progress: number }) => {
    console.log('📋 Operation updated:', data);
  }, []);

  // System alert handler - Backend exact event names  
  const handleSystemAlert = useCallback((alert: { id: string; type: string; severity: 'low' | 'medium' | 'high'; title: string; message: string }) => {
    const { severity, title, message } = alert;
    
    const toastConfig = {
      duration: severity === 'high' ? 10000 : severity === 'medium' ? 6000 : 4000,
      position: 'top-right' as const
    };

    switch (severity) {
      case 'high':
        toast.error(`🚨 ${title}\n${message}`, toastConfig);
        // Browser notification for high severity
        if (Notification.permission === 'granted') {
          new Notification(`🚨 ${title}`, {
            body: message,
            icon: '/alert-icon.png'
          });
        }
        break;
      case 'medium':
        toast.warning(`⚠️ ${title}\n${message}`, toastConfig);
        break;
      case 'low':
        toast(`ℹ️ ${title}\n${message}`, {
          ...toastConfig,
          icon: 'ℹ️'
        });
        break;
      default:
        toast(`📢 ${title}\n${message}`, toastConfig);
    }
  }, []);

  // Setup event listeners - Backend exact event names
  useEffect(() => {
    if (!isConnected) return;

    // Vehicle events - Backend: vehicle:location
    on('vehicle:location', handleVehicleLocation);

    // Passenger events - Backend: pax:checkin  
    on('pax:checkin', handlePassengerCheckIn);

    // Operation events - Backend: operation:update
    on('operation:update', handleOperationUpdate);

    // System alert events - Backend: system:alert
    on('system:alert', handleSystemAlert);

    return () => {
      off('vehicle:location', handleVehicleLocation);
      off('pax:checkin', handlePassengerCheckIn);
      off('operation:update', handleOperationUpdate);
      off('system:alert', handleSystemAlert);
    };
  }, [isConnected, on, off, handleVehicleLocation, handlePassengerCheckIn, handleOperationUpdate, handleSystemAlert]);

  const contextValue: WebSocketContextType = {
    isConnected,
    subscribeToOperation,
    unsubscribeFromOperation,
    subscribeToVehicle,
    unsubscribeFromVehicle,
    emit
  };

  return (
    <WebSocketContext.Provider value={contextValue}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocketContext() {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocketContext must be used within a WebSocketProvider');
  }
  return context;
}

// Convenience hooks - Dokümanındaki pattern'e göre
export function useOperationUpdates() {
  const { subscribeToOperation, unsubscribeFromOperation } = useWebSocketContext();
  
  return {
    subscribeToOperation,
    unsubscribeFromOperation
  };
}

export function useVehicleUpdates() {
  const { subscribeToVehicle, unsubscribeFromVehicle } = useWebSocketContext();
  
  return {
    subscribeToVehicle,
    unsubscribeFromVehicle
  };
}

export function usePassengerUpdates() {
  const { emit } = useWebSocketContext();
  
  const notifyPassengerCheckIn = useCallback((data: { pax_id: string; name: string; operation_id: string }) => {
    emit('pax:checkin', data);
  }, [emit]);
  
  return {
    notifyPassengerCheckIn
  };
}