// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/api/auth/login',
  REGISTER: '/api/auth/register',
  ME: '/api/auth/me',
  VERIFY: '/api/auth/verify',
  CHANGE_PASSWORD: '/api/auth/change-password',
  LOGOUT: '/api/auth/logout',

  // Operations
  OPERATIONS: '/api/operations',
  OPERATIONS_ACTIVE: '/api/operations/active',

  // Vehicles
  VEHICLES: '/api/vehicles',
  VEHICLE_HEARTBEAT: (id: string) => `/api/vehicles/${id}/heartbeat`,

  // Passengers
  PASSENGERS: '/api/pax',
  PASSENGER_CHECKIN: (id: string) => `/api/pax/${id}/checkin`,

  // System
  HEALTH: '/health'
} as const;

// WebSocket Channels
export const WS_CHANNELS = {
  VEHICLE: (vehicleId: string) => `vehicle:${vehicleId}`,
  OPERATION: (operationId: string) => `operation:${operationId}`,
  USER: (userId: string) => `user:${userId}`
} as const;

// WebSocket Events
export const WS_EVENTS = {
  VEHICLE_POSITION: 'vehicle:position',
  MANIFEST_UPDATE: 'manifest:update',
  OPERATION_STATUS: 'operation:status',
  ALERT: 'alert'
} as const;

// User Roles
export const USER_ROLES = {
  ADMIN: 'admin',
  DRIVER: 'driver',
  GUIDE: 'guide',
  OPS_MANAGER: 'ops_manager'
} as const;

// Operation Status
export const OPERATION_STATUS = {
  PLANNED: 'planned',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
} as const;

// Vehicle Status
export const VEHICLE_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  MAINTENANCE: 'maintenance'
} as const;

// Passenger Status
export const PASSENGER_STATUS = {
  WAITING: 'waiting',
  CHECKED_IN: 'checked_in',
  NO_SHOW: 'no_show'
} as const;

// App Configuration
export const APP_CONFIG = {
  NAME: process.env.NEXT_PUBLIC_APP_NAME || 'Karanix Fleet Tracking',
  VERSION: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
  DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE === 'true',
  
  // GPS Heartbeat Interval (15 seconds as per Karanix spec)
  GPS_HEARTBEAT_INTERVAL: 15000,
  
  // WebSocket Reconnection
  WS_RECONNECT_ATTEMPTS: 5,
  WS_RECONNECT_INTERVAL: 3000,
  
  // Map Configuration
  DEFAULT_MAP_CENTER: { lat: 41.0082, lng: 28.9784 }, // Istanbul
  DEFAULT_MAP_ZOOM: 10
} as const;

// Demo Credentials
export const DEMO_CREDENTIALS = {
  ADMIN: {
    email: process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL || 'admin@karanix.com',
    password: process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD || 'demo123'
  },
  DRIVER: {
    email: process.env.NEXT_PUBLIC_DEMO_DRIVER_EMAIL || 'driver@karanix.com',
    password: process.env.NEXT_PUBLIC_DEMO_DRIVER_PASSWORD || 'demo123'
  },
  GUIDE: {
    email: process.env.NEXT_PUBLIC_DEMO_GUIDE_EMAIL || 'guide@karanix.com',
    password: process.env.NEXT_PUBLIC_DEMO_GUIDE_PASSWORD || 'demo123'
  }
} as const;