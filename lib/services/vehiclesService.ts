import { apiClient } from '@/lib/api';
import { Vehicle, VehicleCreateDTO } from '@/types';

export interface VehiclesResponse {
  vehicles?: Vehicle[];
  data?: Vehicle[];
  pagination?: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export class VehiclesService {
  private readonly resource = 'vehicles';

  /**
   * Get all vehicles
   */
  async getAll(filters = {}): Promise<Vehicle[]> {
    try {
      const response = await apiClient.getAll<Vehicle[]>(this.resource, filters);
      return response;
    } catch (error) {
      console.error('Get vehicles error:', error);
      throw error;
    }
  }

  /**
   * Get vehicle by ID
   */
  async getById(id: string): Promise<Vehicle> {
    try {
      const vehicle = await apiClient.getById<Vehicle>(this.resource, id);
      return vehicle;
    } catch (error) {
      console.error('Get vehicle by ID error:', error);
      throw error;
    }
  }

  /**
   * Get active vehicles only
   */
  async getActive(): Promise<Vehicle[]> {
    try {
      const response = await this.getAll({ status: 'active' });
      return response;
    } catch (error) {
      console.error('Get active vehicles error:', error);
      throw error;
    }
  }

  /**
   * Create new vehicle
   */
  async create(vehicleData: VehicleCreateDTO): Promise<Vehicle> {
    try {
      const vehicle = await apiClient.create<Vehicle>(this.resource, vehicleData as unknown as Record<string, unknown>);
      return vehicle;
    } catch (error) {
      console.error('Create vehicle error:', error);
      throw error;
    }
  }

  /**
   * Update existing vehicle
   */
  async update(id: string, vehicleData: Partial<VehicleCreateDTO>): Promise<Vehicle> {
    try {
      const vehicle = await apiClient.update<Vehicle>(this.resource, id, vehicleData as unknown as Record<string, unknown>);
      return vehicle;
    } catch (error) {
      console.error('Update vehicle error:', error);
      throw error;
    }
  }

  /**
   * Delete vehicle
   */
  async delete(id: string): Promise<void> {
    try {
      await apiClient.remove(this.resource, id);
    } catch (error) {
      console.error('Delete vehicle error:', error);
      throw error;
    }
  }

  /**
   * Send heartbeat with location data
   */
  async sendHeartbeat(id: string, location: {
    lat: number;
    lng: number;
    heading?: number;
    speed?: number;
  }): Promise<void> {
    try {
      const heartbeatData = {
        lat: Number(location.lat),
        lng: Number(location.lng),
        heading: location.heading || 0,
        speed: location.speed || 0,
        timestamp: new Date().toISOString()
      };
      
      console.log('Sending heartbeat to API:', {
        vehicleId: id,
        endpoint: `/api/${this.resource}/${id}/heartbeat`,
        data: heartbeatData
      });
      
      const response = await apiClient.post(`/api/${this.resource}/${id}/heartbeat`, heartbeatData);
      console.log('✅ Heartbeat successful:', response);
      return response;
    } catch (error) {
      console.error('❌ Send heartbeat error:', error);
      throw error;
    }
  }
}

export const vehiclesService = new VehiclesService();