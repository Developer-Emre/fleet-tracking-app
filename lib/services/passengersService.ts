import { apiClient } from '@/lib/api';
import { Passenger, CreatePassengerDTO, CheckInRequest } from '@/types';

export class PassengersService {
  private readonly resource = 'pax';

  /**
   * Get all passengers for an operation (manifest)
   */
  async getByOperation(operationId: string): Promise<Passenger[]> {
    try {
      const passengers = await apiClient.get<Passenger[]>(`/api/${this.resource}/operation/${operationId}`);
      return passengers;
    } catch (error) {
      console.error('Get passengers by operation error:', error);
      throw error;
    }
  }

  /**
   * Get passenger by ID
   */
  async getById(id: string): Promise<Passenger> {
    try {
      const passenger = await apiClient.getById<Passenger>(this.resource, id);
      return passenger;
    } catch (error) {
      console.error('Get passenger by ID error:', error);
      throw error;
    }
  }

  /**
   * Create new passenger
   */
  async create(passengerData: CreatePassengerDTO): Promise<Passenger> {
    try {
      const passenger = await apiClient.create<Passenger>(this.resource, passengerData);
      return passenger;
    } catch (error) {
      console.error('Create passenger error:', error);
      throw error;
    }
  }

  /**
   * Update existing passenger
   */
  async update(id: string, passengerData: Partial<CreatePassengerDTO>): Promise<Passenger> {
    try {
      const passenger = await apiClient.update<Passenger>(this.resource, id, passengerData);
      return passenger;
    } catch (error) {
      console.error('Update passenger error:', error);
      throw error;
    }
  }

  /**
   * Delete passenger
   */
  async delete(id: string): Promise<void> {
    try {
      await apiClient.remove(this.resource, id);
    } catch (error) {
      console.error('Delete passenger error:', error);
      throw error;
    }
  }

  /**
   * Check-in passenger
   */
  async checkIn(id: string, checkInData: CheckInRequest): Promise<Passenger> {
    try {
      const passenger = await apiClient.post<Passenger>(`/api/${this.resource}/${id}/checkin`, checkInData);
      return passenger;
    } catch (error) {
      console.error('Check-in passenger error:', error);
      throw error;
    }
  }

  /**
   * Get passenger statistics for an operation
   */
  async getStats(operationId: string): Promise<{
    total: number;
    checked_in: number;
    waiting: number;
    no_show: number;
  }> {
    try {
      const passengers = await this.getByOperation(operationId);
      
      const stats = passengers.reduce((acc, passenger) => {
        acc.total++;
        if (passenger.status === 'checked_in') acc.checked_in++;
        else if (passenger.status === 'waiting') acc.waiting++;
        else if (passenger.status === 'no_show') acc.no_show++;
        return acc;
      }, { total: 0, checked_in: 0, waiting: 0, no_show: 0 });

      return stats;
    } catch (error) {
      console.error('Get passenger stats error:', error);
      throw error;
    }
  }
}

export const passengersService = new PassengersService();