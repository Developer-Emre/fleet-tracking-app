import { apiClient } from '@/lib/api';
import { Operation, CreateOperationDTO, UpdateOperationDTO, OperationFilters } from '@/types';
import { API_ENDPOINTS } from '@/constants';

export interface OperationsResponse {
  operations?: Operation[];
  data?: Operation[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export class OperationsService {
  private readonly resource = 'operations';

  /**
   * Get all operations with filters and pagination
   */
  async getAll(filters: OperationFilters = {}): Promise<Operation[]> {
    try {
      const operations = await apiClient.getAll<Operation[]>(this.resource, filters as Record<string, unknown>);
      return operations;
    } catch (error) {
      console.error('Get operations error:', error);
      throw error;
    }
  }

  /**
   * Get operation by ID with populated fields
   */
  async getById(id: string): Promise<Operation> {
    try {
      const operation = await apiClient.getById<Operation>(this.resource, id);
      return operation;
    } catch (error) {
      console.error('Get operation by ID error:', error);
      throw error;
    }
  }

  /**
   * Create new operation
   */
  async create(operationData: CreateOperationDTO): Promise<Operation> {
    try {
      // Only include code if provided, otherwise let backend auto-generate
      const data = {
        ...operationData,
        ...(operationData.code && { code: operationData.code.toUpperCase() })
      };
      
      const operation = await apiClient.create<Operation>(this.resource, data);
      return operation;
    } catch (error) {
      console.error('Create operation error:', error);
      throw error;
    }
  }

  /**
   * Update existing operation
   */
  async update(id: string, operationData: UpdateOperationDTO): Promise<Operation> {
    try {
      const operation = await apiClient.update<Operation>(this.resource, id, operationData);
      return operation;
    } catch (error) {
      console.error('Update operation error:', error);
      throw error;
    }
  }

  /**
   * Delete operation
   */
  async delete(id: string): Promise<void> {
    try {
      await apiClient.remove(this.resource, id);
    } catch (error) {
      console.error('Delete operation error:', error);
      throw error;
    }
  }

  /**
   * Get active operations
   */
  async getActive(): Promise<Operation[]> {
    try {
      const operations = await apiClient.get<Operation[]>('/api/operations/active');
      return operations;
    } catch (error) {
      console.error('Get active operations error:', error);
      throw error;
    }
  }

  /**
   * Update operation status
   */
  async updateStatus(id: string, status: Operation['status']): Promise<Operation> {
    try {
      const operation = await apiClient.put<Operation>(`/api/operations/${id}/status`, { status });
      return operation;
    } catch (error) {
      console.error('Update operation status error:', error);
      throw error;
    }
  }

  /**
   * Start operation (helper method)
   */
  async start(id: string): Promise<Operation> {
    return this.updateStatus(id, 'active');
  }

  /**
   * Complete operation (helper method)
   */
  async complete(id: string): Promise<Operation> {
    return this.updateStatus(id, 'completed');
  }

  /**
   * Cancel operation (helper method)
   */
  async cancel(id: string): Promise<Operation> {
    return this.updateStatus(id, 'cancelled');
  }

  /**
   * Get operations by date - specialized filters
   */
  async getByDate(date: string = 'today'): Promise<Operation[]> {
    try {
      const operations = await apiClient.get<Operation[]>(`/api/operations?date=${date}`);
      return operations;
    } catch (error) {
      console.error('Get operations by date error:', error);
      throw error;
    }
  }

  /**
   * Get operations by status
   */
  async getByStatus(status: Operation['status']): Promise<Operation[]> {
    try {
      const response = await this.getAll({ status });
      return response.operations || response.data || [];
    } catch (error) {
      console.error('Get operations by status error:', error);
      throw error;
    }
  }

  /**
   * Get operations by vehicle
   */
  async getByVehicle(vehicleId: string): Promise<Operation[]> {
    try {
      const response = await this.getAll({ vehicle_id: vehicleId });
      return response.operations || response.data || [];
    } catch (error) {
      console.error('Get operations by vehicle error:', error);
      throw error;
    }
  }

  /**
   * Get operations by driver
   */
  async getByDriver(driverId: string): Promise<Operation[]> {
    try {
      const response = await this.getAll({ driver_id: driverId });
      return response.operations || response.data || [];
    } catch (error) {
      console.error('Get operations by driver error:', error);
      throw error;
    }
  }

  /**
   * Search operations with multiple filters
   */
  async search(filters: OperationFilters): Promise<{
    operations: Operation[];
    pagination: OperationsResponse['pagination'];
  }> {
    try {
      const response = await this.getAll(filters);
      return {
        operations: response.operations || response.data || [],
        pagination: response.pagination
      };
    } catch (error) {
      console.error('Search operations error:', error);
      throw error;
    }
  }

  /**
   * Get operations statistics
   */
  async getStats(): Promise<{
    total: number;
    planned: number;
    active: number;
    completed: number;
    cancelled: number;
    today: number;
  }> {
    try {
      const [
        totalResponse,
        plannedResponse,
        activeResponse,
        completedResponse,
        cancelledResponse,
        todayResponse
      ] = await Promise.all([
        this.getAll({ limit: 1 }),
        this.getAll({ status: 'planned', limit: 1 }),
        this.getAll({ status: 'active', limit: 1 }),
        this.getAll({ status: 'completed', limit: 1 }),
        this.getAll({ status: 'cancelled', limit: 1 }),
        this.getAll({ date: 'today', limit: 1 })
      ]);

      return {
        total: totalResponse.pagination.total,
        planned: plannedResponse.pagination.total,
        active: activeResponse.pagination.total,
        completed: completedResponse.pagination.total,
        cancelled: cancelledResponse.pagination.total,
        today: todayResponse.pagination.total
      };
    } catch (error) {
      console.error('Get operations stats error:', error);
      throw error;
    }
  }

  /**
   * Start an operation (using status update endpoint)
   */
  async startOperation(operationId: string): Promise<Operation> {
    try {
      const operation = await apiClient.put<Operation>(`${API_ENDPOINTS.OPERATIONS}/${operationId}/status`, { 
        status: 'active' 
      });
      return operation;
    } catch (error) {
      console.error('Start operation error:', error);
      throw error;
    }
  }

  /**
   * Complete an operation (using status update endpoint)
   */
  async completeOperation(operationId: string): Promise<Operation> {
    try {
      const operation = await apiClient.put<Operation>(`${API_ENDPOINTS.OPERATIONS}/${operationId}/status`, { 
        status: 'completed' 
      });
      return operation;
    } catch (error) {
      console.error('Complete operation error:', error);
      throw error;
    }
  }
}

export const operationsService = new OperationsService();