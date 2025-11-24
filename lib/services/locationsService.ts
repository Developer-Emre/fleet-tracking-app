import { apiClient } from '@/lib/api';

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

export interface UpdateLocationDTO {
  name?: string;
  location_type?: 'hotel' | 'airport' | 'tourist_spot' | 'residential' | 'commercial' | 'other';
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };
  coordinates?: {
    lat?: number;
    lng?: number;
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

export interface LocationQueryParams {
  location_type?: string;
  status?: string;
  search?: string;
  near?: {
    lat: number;
    lng: number;
    radius: number;
  };
  page?: number;
  limit?: number;
  sort?: string;
}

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

class LocationsService {
  // Location CRUD operations
  async getAll(params?: LocationQueryParams): Promise<Location[]> {
    const response = await apiClient.get('/api/locations', { params });
    return response.data || [];
  }

  async getById(id: string): Promise<Location> {
    const response = await apiClient.get(`/api/locations/${id}`);
    return response.data;
  }

  async create(data: CreateLocationDTO): Promise<Location> {
    const response = await apiClient.post('/api/locations', data);
    return response.data;
  }

  async update(id: string, data: UpdateLocationDTO): Promise<Location> {
    const response = await apiClient.put(`/api/locations/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/locations/${id}`);
  }

  // Geospatial queries
  async getNearby(lat: number, lng: number, radius: number = 5): Promise<Location[]> {
    const response = await apiClient.get('/api/locations/nearby', {
      params: { lat, lng, radius }
    });
    return response.data || [];
  }

  // Location statistics
  async getStats(): Promise<{
    total: number;
    active: number;
    by_type: Record<string, number>;
  }> {
    try {
      const locations = await this.getAll();
      
      const stats = {
        total: locations.length,
        active: locations.filter(l => l.status === 'active').length,
        by_type: locations.reduce((acc, location) => {
          acc[location.location_type] = (acc[location.location_type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      };

      return stats;
    } catch (error) {
      console.error('Error fetching location stats:', error);
      throw new Error('Failed to fetch location statistics');
    }
  }

  // Get locations near coordinates
  async getLocationsNear(lat: number, lng: number, radius: number = 5): Promise<Location[]> {
    try {
      const response = await apiClient.get<{
        success: boolean;
        data: Location[];
        count: number;
      }>(`/locations/near?lat=${lat}&lng=${lng}&radius=${radius}`);
      
      return response.data.data;
    } catch (error) {
      console.error('Error fetching nearby locations:', error);
      throw new Error('Failed to fetch nearby locations');
    }
  }

  // Get locations with filtering and pagination
  async getLocationsFiltered(params: {
    location_type?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
    sort?: string;
  } = {}): Promise<{
    data: Location[];
    pagination: {
      current_page: number;
      per_page: number;
      total_pages: number;
      total_items: number;
    };
  }> {
    try {
      const queryParams = new URLSearchParams();
      
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });

      const response = await apiClient.get<{
        success: boolean;
        data: Location[];
        pagination: {
          current_page: number;
          per_page: number;
          total_pages: number;
          total_items: number;
        };
      }>(`/locations?${queryParams.toString()}`);
      
      return {
        data: response.data.data,
        pagination: response.data.pagination
      };
    } catch (error) {
      console.error('Error fetching filtered locations:', error);
      throw new Error('Failed to fetch filtered locations');
    }
  }
}

class CustomerLocationsService {
  // Customer Location assignment operations
  async getAll(params?: {
    customer_id?: string;
    location_id?: string;
    assignment_type?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<CustomerLocation[]> {
    const response = await apiClient.get('/api/customer-locations', { params });
    return response.data || [];
  }

  async getById(id: string): Promise<CustomerLocation> {
    const response = await apiClient.get(`/api/customer-locations/${id}`);
    return response.data;
  }

  async create(data: CreateCustomerLocationDTO): Promise<CustomerLocation> {
    const response = await apiClient.post('/api/customer-locations', data);
    return response.data;
  }

  async update(id: string, data: UpdateCustomerLocationDTO): Promise<CustomerLocation> {
    const response = await apiClient.put(`/api/customer-locations/${id}`, data);
    return response.data;
  }

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/customer-locations/${id}`);
  }

  async updateStatus(id: string, status: CustomerLocation['status']): Promise<CustomerLocation> {
    const response = await apiClient.patch(`/api/customer-locations/${id}/status`, { status });
    return response.data;
  }

  // Get assignments by location
  async getByLocation(locationId: string, status?: string): Promise<{
    location: Location;
    assignments: CustomerLocation[];
    count: number;
  }> {
    const response = await apiClient.get(`/api/customer-locations/location/${locationId}`, {
      params: { status }
    });
    return response.data;
  }

  // Customer location statistics
  async getStats(): Promise<{
    total_assignments: number;
    today_assignments: number;
    by_status: Record<string, number>;
    by_type: Record<string, number>;
    popular_locations: Array<{
      location_id: string;
      name: string;
      assignment_count: number;
    }>;
  }> {
    try {
      const assignments = await this.getAll();
      const today = new Date().toDateString();
      
      const stats = {
        total_assignments: assignments.length,
        today_assignments: assignments.filter(a => 
          new Date(a.assigned_at).toDateString() === today
        ).length,
        by_status: assignments.reduce((acc, assignment) => {
          acc[assignment.status] = (acc[assignment.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        by_type: assignments.reduce((acc, assignment) => {
          acc[assignment.assignment_type] = (acc[assignment.assignment_type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        popular_locations: [] // This could be calculated from assignment frequency
      };

      return stats;
    } catch (error) {
      console.error('Error fetching customer location stats:', error);
      throw new Error('Failed to fetch customer location statistics');
    }
  }
}

export const locationsService = new LocationsService();
export const customerLocationsService = new CustomerLocationsService();