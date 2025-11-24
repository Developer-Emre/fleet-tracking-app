// Backend API'den gelen responses için types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

// Pagination Types
export interface Pagination {
  current_page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface PaginatedResponse<T> {
  operations?: T[];
  data?: T[];
  pagination: Pagination;
}
// User Types
export interface User {
  _id: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'driver' | 'guide' | 'ops_manager';
  first_name: string;
  last_name: string;
  phone: string;
  vehicle_id?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: Omit<User, 'password_hash'>;
  token: string;
  expires_in: number;
}

// Vehicle Types
export interface Vehicle {
  _id: string;
  id?: string; // Backend'den gelen alternate ID
  plate: string;
  vehicle_model: string;
  capacity: number;
  assigned_driver_id?: {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
    role: string;
    permissions?: object;
  } | null;
  device_id?: string;
  status: 'active' | 'inactive' | 'maintenance' | 'retired';
  last_ping?: {
    lat?: number;
    lng?: number;
    heading?: number;
    speed?: number;
    timestamp?: string | null;
  } | null;
  last_ping_geojson?: {
    type: string;
    coordinates: number[];
  } | null;
  last_seen?: string | null;
  is_online?: boolean;
  created_at: string;
  updated_at: string;
  __v?: number;
}

// Vehicle Create/Update DTO
export interface VehicleCreateDTO {
  plate: string;
  vehicle_model: string;
  capacity: number;
  device_id?: string;
  assigned_driver_id?: string;
  status: 'active' | 'inactive' | 'maintenance' | 'retired';
  lat?: number;
  lng?: number;
  heading?: number;
  speed?: number;
}

export interface VehicleHeartbeat {
  lat: number;
  lng: number;
  heading?: number;
  speed?: number;
  timestamp: string;
}

// Operation Types - Backend Model'e uygun
export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface Operation {
  _id: string;
  code: string;
  tour_name: string;
  date: string;
  start_time: string;
  vehicle_id: string | Vehicle | null;
  driver_id: string | User | null;
  guide_id: string | User | null;
  total_pax: number;
  checked_in_count: number;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  route: RoutePoint[];
  created_at: string;
  updated_at: string;
  // Populated fields (when populated by backend) - backward compatibility
  vehicle?: Vehicle;
  driver?: User;
  guide?: User;
  // Virtual field
  duration?: number;
}

// Operation Creation/Update DTOs
export interface CreateOperationDTO {
  code?: string; // Optional - backend can auto-generate
  tour_name: string;
  date: string;
  start_time: string;
  vehicle_id?: string | null;
  driver_id?: string | null;
  guide_id?: string | null;
  total_pax: number;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  route?: RoutePoint[];
}

export interface UpdateOperationDTO {
  code?: string;
  tour_name?: string;
  date?: string;
  start_time?: string;
  vehicle_id?: string | null;
  driver_id?: string | null;
  guide_id?: string | null;
  route?: RoutePoint[];
  status?: 'planned' | 'active' | 'completed' | 'cancelled';
  total_pax?: number;
  checked_in_count?: number;
}

// Operation Filters & Query Parameters
export interface OperationFilters {
  status?: 'planned' | 'active' | 'completed' | 'cancelled';
  date?: string; // 'today' | 'tomorrow' | 'YYYY-MM-DD'
  date_from?: string;
  date_to?: string;
  vehicle_id?: string;
  driver_id?: string;
  guide_id?: string;
  page?: number;
  limit?: number;
}

// Passenger (Pax) Types
export interface Passenger {
  _id: string;
  pax_id: string; // Unique passenger ID
  name: string;
  phone?: string;
  email?: string;
  pickup_point?: {
    lat: number;
    lng: number;
    address: string;
  };
  seat_no?: string;
  status: 'waiting' | 'checked_in' | 'no_show';
  operation_id: string | Operation;
  checked_in_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePassengerDTO {
  name: string;
  phone?: string;
  email?: string;
  pickup_point?: {
    lat: number;
    lng: number;
    address: string;
  };
  seat_no?: string;
  operation_id: string;
  notes?: string;
}

export interface CheckInRequest {
  method: 'qr' | 'manual';
  gps?: {
    lat: number;
    lng: number;
  };
  photoUrl?: string;
  eventId: string;
}

// Operation Types - Backend Model'e uygun  
export interface RoutePoint {
  lat: number;
  lng: number;
}

// WebSocket Types
export interface WebSocketMessage {
  type: string;
  data: unknown;
  timestamp: string;
}

export interface VehiclePositionUpdate {
  vehicle_id: string;
  operation_id?: string;
  position: VehicleHeartbeat;
}

export interface ManifestUpdate {
  operation_id: string;
  passenger_id: string;
  status: string;
  checked_in_count: number;
}

// UI State Types
export interface LoadingState {
  [key: string]: boolean;
}

export interface ErrorState {
  [key: string]: string | null;
}

// Location Types
export interface Location {
  _id: string;
  location_id: string;
  name: string;
  location_type: 'hotel' | 'airport' | 'tourist_spot' | 'residential' | 'commercial' | 'other';
  address: {
    street?: string;
    city: string;
    state?: string;
    country: string;
    postal_code?: string;
  };
  coordinates: {
    lat: number;
    lng: number;
  };
  description?: string;
  status: 'active' | 'inactive';
  capacity?: number;
  amenities?: string[];
  contact?: {
    phone?: string;
    email?: string;
    website?: string;
  };
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateLocationDTO {
  location_id: string;
  name: string;
  location_type: 'hotel' | 'airport' | 'tourist_spot' | 'residential' | 'commercial' | 'other';
  address: {
    street?: string;
    city: string;
    state?: string;
    country: string;
    postal_code?: string;
  };
  coordinates: {
    lat: number;
    lng: number;
  };
  description?: string;
  capacity?: number;
  amenities?: string[];
  contact?: {
    phone?: string;
    email?: string;
    website?: string;
  };
}

export interface UpdateLocationDTO extends Partial<Omit<CreateLocationDTO, 'location_id'>> {
  status?: 'active' | 'inactive';
}

// Customer Location Assignment Types
export interface CustomerLocation {
  _id: string;
  customer_id: string;
  location_id: string;
  assignment_type: 'pickup' | 'dropoff' | 'both';
  status: 'assigned' | 'confirmed' | 'pickup_completed' | 'dropoff_completed' | 'cancelled' | 'no_show';
  check_in_date?: string;
  check_out_date?: string;
  guest_count?: number;
  special_requests?: string;
  room_number?: string;
  notes?: string;
  created_by: string;
  assigned_at: string;
  updated_at: string;
  location_details?: Location;
}

export interface CreateCustomerLocationDTO {
  customer_id: string;
  location_id: string;
  assignment_type: 'pickup' | 'dropoff' | 'both';
  check_in_date?: string;
  check_out_date?: string;
  guest_count?: number;
  special_requests?: string;
  room_number?: string;
  notes?: string;
}

export interface UpdateCustomerLocationDTO extends Partial<CreateCustomerLocationDTO> {
  status?: 'assigned' | 'confirmed' | 'pickup_completed' | 'dropoff_completed' | 'cancelled' | 'no_show';
}