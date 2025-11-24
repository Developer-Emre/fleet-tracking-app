import { Operation, Passenger, Vehicle } from './index';

// WebSocket user interface
export interface SocketUser {
  id: string;
  email: string;
  role: string;
  firstName?: string;
  lastName?: string;
}

// WebSocket event payloads
export interface VehicleLocationPayload {
  lat: number;
  lng: number;
  heading?: number;
  speed?: number;
  timestamp: Date;
}

export interface OperationUpdatePayload {
  status?: string;
  checked_in_count?: number;
  total_pax?: number;
  progress?: number;
}

export interface PaxCheckInPayload {
  pax_id: string;
  name: string;
  status: string;
  checked_in_at?: Date;
}

export interface SystemAlertPayload {
  message: string;
  type: 'info' | 'warning' | 'error';
  timestamp: Date;
}

// WebSocket event data interfaces
export interface VehicleLocationEvent {
  vehicleId: string;
  location: VehicleLocationPayload;
  timestamp: Date;
}

export interface OperationUpdateEvent {
  operationId: string;
  status?: string;
  checked_in_count?: number;
  total_pax?: number;
  progress?: number;
  timestamp: Date;
}

export interface PaxCheckInEvent {
  operationId: string;
  passenger: PaxCheckInPayload;
  timestamp: Date;
}

export interface SystemAlertEvent {
  message: string;
  type: 'info' | 'warning' | 'error';
  timestamp: Date;
  id?: string;
}

// Connection statistics
export interface ConnectionStats {
  totalConnected: number;
  byRole: Record<string, number>;
  rooms: Record<string, number>;
  uptime: number;
}

// Frontend WebSocket Events for compatibility with existing code
export interface WebSocketEvents {
  // Operation Updates
  'operation:created': Operation;
  'operation:updated': Operation;
  'operation:deleted': { id: string };
  'operation:status_changed': { id: string; status: string; timestamp: string };

  // Passenger Updates  
  'passenger:checked_in': Passenger;
  'passenger:created': Passenger;
  'passenger:updated': Passenger;
  'passenger:deleted': { id: string };
  'passenger:status_changed': { id: string; status: string; timestamp: string };
  
  // Vehicle Updates
  'vehicle:location_updated': { 
    id: string; 
    coordinates: { lat: number; lng: number }; 
    timestamp: string;
    speed?: number;
    heading?: number;
  };
  'vehicle:status_changed': { id: string; status: string; timestamp: string };
  'vehicle:updated': Vehicle;
  
  // Socket.IO specific events
  'vehicle:location': VehicleLocationEvent;
  'operation:update': OperationUpdateEvent;
  'pax:checkin': PaxCheckInEvent;
  'system:alert': SystemAlertEvent;
  
  // Connection events
  'connection:confirmed': {
    message: string;
    userId: string;
    role: string;
    timestamp: Date;
  };
  
  'subscription:confirmed': {
    type: string;
    id: string;
    timestamp: Date;
  };
  
  'subscription:error': {
    type: string;
    id: string;
    error: string;
  };
  
  // General Notifications
  'notification': { 
    type: 'success' | 'warning' | 'error' | 'info'; 
    message: string; 
    title?: string;
    timestamp: string;
  };
}

// WebSocket Connection States
export type WebSocketState = 'connecting' | 'connected' | 'disconnected' | 'error';

// WebSocket Hook Options
export interface WebSocketOptions {
  url?: string;
  autoConnect?: boolean;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
  onReconnect?: () => void;
}

// Event Subscription
export interface EventSubscription<T extends keyof WebSocketEvents = keyof WebSocketEvents> {
  event: T;
  handler: (data: WebSocketEvents[T]) => void;
}

// WebSocket room types
export type WebSocketRoom = 
  | `role:${string}`
  | `user:${string}`
  | `vehicle:${string}`
  | `operation:${string}`;

// WebSocket Message for backward compatibility
export interface WebSocketMessage<T extends keyof WebSocketEvents = keyof WebSocketEvents> {
  type: T;
  data: WebSocketEvents[T];
  timestamp: string;
  id?: string;
}