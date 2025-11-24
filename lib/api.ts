import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { ApiResponse, AuthResponse, User, Passenger, VehicleHeartbeat, CheckInRequest, CreateOperationDTO, UpdateOperationDTO } from '@/types';
import { API_ENDPOINTS } from '@/constants';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle common errors
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          localStorage.removeItem('auth_token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Helper method to extract data from API response
  private extractData<T>(response: AxiosResponse<ApiResponse<T>>): T {
    return response.data.data!;
  }

  // Generic Methods - Reusable for all endpoints
  async get<T>(endpoint: string, params?: Record<string, unknown>): Promise<T> {
    const response = await this.client.get<ApiResponse<T>>(endpoint, { params });
    return this.extractData(response);
  }

  async post<T>(endpoint: string, data?: Record<string, unknown> | VehicleHeartbeat | CheckInRequest | CreateOperationDTO): Promise<T> {
    const response = await this.client.post<ApiResponse<T>>(endpoint, data);
    return this.extractData(response);
  }

  async put<T>(endpoint: string, data?: Record<string, unknown> | UpdateOperationDTO): Promise<T> {
    const response = await this.client.put<ApiResponse<T>>(endpoint, data);
    return this.extractData(response);
  }

  async delete<T>(endpoint: string): Promise<T> {
    const response = await this.client.delete<ApiResponse<T>>(endpoint);
    return this.extractData(response);
  }

  // Auth Methods - Keep these as they're specialized
  async login(email: string, password: string): Promise<AuthResponse> {
    return this.post<AuthResponse>(API_ENDPOINTS.LOGIN, { email, password });
  }

  async register(userData: {
    email: string;
    password: string;
    role: string;
    first_name: string;
    last_name: string;
    phone: string;
    vehicle_id?: string;
  }): Promise<AuthResponse> {
    return this.post<AuthResponse>(API_ENDPOINTS.REGISTER, userData);
  }

  async getCurrentUser(): Promise<User> {
    return this.get<User>(API_ENDPOINTS.ME);
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await this.post(API_ENDPOINTS.CHANGE_PASSWORD, {
      old_password: oldPassword,
      new_password: newPassword,
    });
  }

  // Generic Resource Methods - Works for any resource
  async getAll<T>(resource: string, params?: Record<string, unknown>): Promise<T> {
    return this.get<T>(`/api/${resource}`, params);
  }

  async getById<T>(resource: string, id: string): Promise<T> {
    return this.get<T>(`/api/${resource}/${id}`);
  }

  async create<T>(resource: string, data: Record<string, unknown> | CreateOperationDTO): Promise<T> {
    return this.post<T>(`/api/${resource}`, data as CreateOperationDTO);
  }

  async update<T>(resource: string, id: string, data: Record<string, unknown> | UpdateOperationDTO): Promise<T> {
    return this.put<T>(`/api/${resource}/${id}`, data as UpdateOperationDTO);
  }

  async remove<T>(resource: string, id: string): Promise<T> {
    return this.delete<T>(`/api/${resource}/${id}`);
  }

  // Specialized Methods - Only when needed
  async sendVehicleHeartbeat(vehicleId: string, heartbeat: VehicleHeartbeat): Promise<void> {
    await this.post(API_ENDPOINTS.VEHICLE_HEARTBEAT(vehicleId), heartbeat);
  }

  async checkInPassenger(passengerId: string, checkInData: CheckInRequest): Promise<Passenger> {
    return this.post<Passenger>(API_ENDPOINTS.PASSENGER_CHECKIN(passengerId), checkInData);
  }

  // Health Check
  async healthCheck(): Promise<{ status: string; timestamp: string; environment: string }> {
    const response = await this.client.get(API_ENDPOINTS.HEALTH);
    return response.data;
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
export default apiClient;