import { apiClient } from '@/lib/api';
import { User } from '@/types';

export interface UsersResponse {
  users?: User[];
  data?: User[];
  pagination?: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export interface UserFilters {
  role?: 'admin' | 'driver' | 'guide' | 'ops_manager';
  status?: string;
  page?: number;
  per_page?: number;
}

export class UsersService {
  private readonly resource = 'auth/users';

  /**
   * Get all users with filters
   */
  async getAll(filters: UserFilters = {}): Promise<User[]> {
    try {
      // apiClient.getAll already returns the `data` payload from the API.
      // For the users endpoint the payload is an array of users.
      const users = await apiClient.getAll<User[]>(this.resource, filters as Record<string, unknown>);
      return users || [];
    } catch (error) {
      console.error('Get users error:', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getById(id: string): Promise<User> {
    try {
      const user = await apiClient.getById<User>('auth/users', id);
      return user;
    } catch (error) {
      console.error('Get user by ID error:', error);
      throw error;
    }
  }

  /**
   * Get drivers only
   */
  async getDrivers(): Promise<User[]> {
    try {
      const users = await this.getAll({ role: 'driver' });
      return users;
    } catch (error) {
      console.error('Get drivers error:', error);
      throw error;
    }
  }

  /**
   * Get guides only
   */
  async getGuides(): Promise<User[]> {
    try {
      const users = await this.getAll({ role: 'guide' });
      return users;
    } catch (error) {
      console.error('Get guides error:', error);
      throw error;
    }
  }

  /**
   * Get users by role
   */
  async getByRole(role: 'admin' | 'driver' | 'guide' | 'ops_manager'): Promise<User[]> {
    try {
      const users = await this.getAll({ role });
      return users;
    } catch (error) {
      console.error('Get users by role error:', error);
      throw error;
    }
  }

  /**
   * Create new user
   */
  async create(userData: Omit<User, '_id' | 'created_at' | 'updated_at'>): Promise<User> {
    try {
      const user = await apiClient.create<User>('auth/register', userData);
      return user;
    } catch (error) {
      console.error('Create user error:', error);
      throw error;
    }
  }

  /**
   * Update existing user
   */
  async update(id: string, userData: Partial<User>): Promise<User> {
    try {
      const user = await apiClient.update<User>('auth/users', id, userData);
      return user;
    } catch (error) {
      console.error('Update user error:', error);
      throw error;
    }
  }

  /**
   * Delete user
   */
  async delete(id: string): Promise<void> {
    try {
      await apiClient.remove('auth/users', id);
    } catch (error) {
      console.error('Delete user error:', error);
      throw error;
    }
  }
}

export const usersService = new UsersService();