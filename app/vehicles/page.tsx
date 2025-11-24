'use client';

import { useState, useEffect } from 'react';
import { Plus, Search, Trash2, Edit, Clock, Wifi, WifiOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { vehiclesService } from '@/lib/services/vehiclesService';
import { usersService } from '@/lib/services/usersService';
import { Vehicle, User } from '@/types';
import Layout from '@/components/layout/Layout';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function VehiclesPage() {
  const { on, off } = useWebSocket();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const [formData, setFormData] = useState({
    plate: '',
    vehicle_model: '',
    capacity: 0,
    device_id: '',
    assigned_driver_id: '',
    status: 'active' as 'active' | 'inactive' | 'maintenance' | 'retired',
    lat: 41.0082,  // Istanbul default
    lng: 28.9784   // Istanbul default
  });

  useEffect(() => {
    loadData();
  }, []);

  // WebSocket real-time updates for vehicles
  useEffect(() => {
    const handleVehicleLocationUpdate = ({ id, coordinates, timestamp }: { id: string; coordinates: { lat: number; lng: number }; timestamp: string }) => {
      setVehicles(prev => 
        prev.map(vehicle => 
          vehicle._id === id 
            ? { 
                ...vehicle, 
                last_location: coordinates,
                last_location_update: timestamp
              } 
            : vehicle
        )
      );
      // Show location update notification for demo
      const vehicle = vehicles.find(v => v._id === id);
      if (vehicle) {
        toast.success(`${vehicle.plate} location updated`, { duration: 2000 });
      }
    };

    // Listen to backend exact event names only  
    on('vehicle:location', handleVehicleLocationUpdate);

    return () => {
      off('vehicle:location', handleVehicleLocationUpdate);
    };
  }, [on, off, vehicles]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [vehiclesData, driversData] = await Promise.all([
        vehiclesService.getAll(),
        usersService.getDrivers()
      ]);
      console.log('Vehicles data:', vehiclesData);
      console.log('Drivers data:', driversData);
      setVehicles(vehiclesData);
      setDrivers(driversData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load vehicles data');
    } finally {
      setLoading(false);
    }
  };

  const filteredVehicles = vehicles.filter((vehicle: Vehicle) => {
    const matchesSearch = 
      vehicle.plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.vehicle_model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (vehicle.assigned_driver_id && 
        `${vehicle.assigned_driver_id.first_name} ${vehicle.assigned_driver_id.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || vehicle.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleCreate = async () => {
    try {
      const createData = {
        plate: formData.plate,
        vehicle_model: formData.vehicle_model,
        capacity: formData.capacity,
        device_id: formData.device_id || undefined,
        assigned_driver_id: formData.assigned_driver_id || undefined,
        status: formData.status
      };
      
      // Create vehicle first
      const createdVehicle = await vehiclesService.create(createData);
      
      // Send initial location via heartbeat endpoint
      if (formData.lat && formData.lng) {
        try {
          console.log('Sending heartbeat for vehicle:', {
            vehicleId: createdVehicle.data?.id || createdVehicle._id,
            plate: createdVehicle.data?.plate || createdVehicle.plate,
            location: { lat: formData.lat, lng: formData.lng }
          });
          
          await vehiclesService.sendHeartbeat(createdVehicle.data?.id || createdVehicle._id, {
            lat: formData.lat,
            lng: formData.lng,
            heading: 0,
            speed: 0
          });
          
          console.log('✅ Initial location set successfully via heartbeat');
          toast.success('Vehicle created with location!');
        } catch (heartbeatError) {
          console.error('❌ Failed to set initial location:', heartbeatError);
          toast.error('Vehicle created but failed to set initial location');
        }
      } else {
        toast.success('Vehicle created successfully!');
      }
      
      await loadData();
      setIsCreateModalOpen(false);
      resetForm();
    } catch (error: unknown) {
      console.error('Error creating vehicle:', error);
      
      // Handle different error types
      let errorMessage = 'Failed to create vehicle. Please try again.';
      
      if (error && typeof error === 'object' && 'response' in error) {
        // Axios error with response
        const axiosError = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
        if (axiosError.response?.data?.error) {
          errorMessage = axiosError.response.data.error;
        } else if (axiosError.response?.data?.message) {
          errorMessage = axiosError.response.data.message;
        } else if (axiosError.message) {
          errorMessage = axiosError.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      // Show specific error message
      if (errorMessage.includes('plate already exists')) {
        toast.error(`Vehicle with plate "${formData.plate}" already exists. Please use a different plate number.`);
      } else if (errorMessage.includes('E11000') || errorMessage.includes('duplicate key')) {
        toast.error(`Vehicle with plate "${formData.plate}" already exists. Please use a different plate number.`);
      } else {
        toast.error(errorMessage);
      }
    }
  };

  const handleDelete = async () => {
    if (!selectedVehicle) return;
    
    try {
      await vehiclesService.delete(selectedVehicle._id);
      await loadData();
      setIsDeleteModalOpen(false);
      setSelectedVehicle(null);
      toast.success('Vehicle deleted successfully!');
    } catch (error: unknown) {
      console.error('Error deleting vehicle:', error);
      
      // Handle different error types
      let errorMessage = 'Failed to delete vehicle. Please try again.';
      
      if (error && typeof error === 'object' && 'response' in error) {
        // Axios error with response
        const axiosError = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
        if (axiosError.response?.data?.error) {
          errorMessage = axiosError.response.data.error;
        } else if (axiosError.response?.data?.message) {
          errorMessage = axiosError.response.data.message;
        } else if (axiosError.message) {
          errorMessage = axiosError.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    }
  };

  const openDeleteModal = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setIsDeleteModalOpen(true);
  };

  const openEditModal = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setFormData({
      plate: vehicle.plate,
      vehicle_model: vehicle.vehicle_model,
      capacity: vehicle.capacity,
      device_id: vehicle.device_id || '',
      assigned_driver_id: vehicle.assigned_driver_id?._id || '',
      status: vehicle.status,
      lat: vehicle.last_location?.lat || 41.0082,  // Use existing location or default
      lng: vehicle.last_location?.lng || 28.9784   // Use existing location or default
    });
    setIsEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedVehicle) return;
    
    try {
      const updateData = {
        plate: formData.plate,
        vehicle_model: formData.vehicle_model,
        capacity: formData.capacity,
        device_id: formData.device_id || undefined,
        assigned_driver_id: formData.assigned_driver_id || undefined,
        status: formData.status,
        updated_location: {
          lat: formData.lat,
          lng: formData.lng
        }
      };
      
      await vehiclesService.update(selectedVehicle._id, updateData);
      await loadData();
      setIsEditModalOpen(false);
      setSelectedVehicle(null);
      resetForm();
      toast.success('Vehicle updated successfully!');
    } catch (error: unknown) {
      console.error('Error updating vehicle:', error);
      
      // Handle different error types
      let errorMessage = 'Failed to update vehicle. Please try again.';
      
      if (error && typeof error === 'object' && 'response' in error) {
        // Axios error with response
        const axiosError = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
        if (axiosError.response?.data?.error) {
          errorMessage = axiosError.response.data.error;
        } else if (axiosError.response?.data?.message) {
          errorMessage = axiosError.response.data.message;
        } else if (axiosError.message) {
          errorMessage = axiosError.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      // Show specific error message
      if (errorMessage.includes('plate already exists')) {
        toast.error(`Vehicle with plate "${formData.plate}" already exists. Please use a different plate number.`);
      } else if (errorMessage.includes('E11000') || errorMessage.includes('duplicate key')) {
        toast.error(`Vehicle with plate "${formData.plate}" already exists. Please use a different plate number.`);
      } else {
        toast.error(errorMessage);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      plate: '',
      vehicle_model: '',
      capacity: 0,
      device_id: '',
      assigned_driver_id: '',
      status: 'active',
      lat: 41.0082,  // Istanbul default
      lng: 28.9784   // Istanbul default
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { text: 'Active', className: 'bg-green-100 text-green-800' },
      inactive: { text: 'Inactive', className: 'bg-gray-100 text-gray-800' },
      maintenance: { text: 'Maintenance', className: 'bg-yellow-100 text-yellow-800' },
      retired: { text: 'Retired', className: 'bg-red-100 text-red-800' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        {config.text}
      </span>
    );
  };

  const isOnline = (vehicle: Vehicle): boolean => {
    // Use backend's is_online field if available, otherwise calculate from last_ping
    if (vehicle.is_online !== undefined) {
      return vehicle.is_online;
    }
    
    if (!vehicle.last_ping?.timestamp) return false;
    
    const lastPing = new Date(vehicle.last_ping.timestamp);
    const now = new Date();
    const diffMinutes = (now.getTime() - lastPing.getTime()) / (1000 * 60);
    
    return diffMinutes < 5;
  };

  const getLastSeenText = (vehicle: Vehicle): string => {
    // Use backend's last_seen field if available, otherwise fallback to last_ping
    const lastSeenTime = vehicle.last_seen || vehicle.last_ping?.timestamp;
    
    if (!lastSeenTime) return 'Never seen';
    
    const lastSeen = new Date(lastSeenTime);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastSeen.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Online now';
    if (diffMinutes < 60) return `${diffMinutes} minutes ago`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} days ago`;
  };

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto p-6">
          <div className="flex justify-center items-center h-64">
            <div className="text-lg">Loading...</div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Vehicles</h1>
            <p className="text-gray-600">
              Manage your fleet and track vehicle status
            </p>
          </div>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Vehicle
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <h2 className="text-lg font-medium mb-4">Filters</h2>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by plate, model or driver..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="maintenance">Maintenance</option>
                <option value="retired">Retired</option>
              </select>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid gap-4 md:grid-cols-4 mb-6">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="text-2xl font-bold">{vehicles.length}</div>
            <div className="text-gray-600">Total Vehicles</div>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <div className="text-2xl font-bold text-green-600">
              {vehicles.filter((v: Vehicle) => v.status === 'active').length}
            </div>
            <div className="text-gray-600">Active Vehicles</div>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <div className="text-2xl font-bold text-blue-600">
              {vehicles.filter((v: Vehicle) => isOnline(v)).length}
            </div>
            <div className="text-gray-600">Online Vehicles</div>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <div className="text-2xl font-bold text-yellow-600">
              {vehicles.filter((v: Vehicle) => v.status === 'maintenance').length}
            </div>
            <div className="text-gray-600">In Maintenance</div>
          </div>
        </div>      {/* Vehicles Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium">Vehicle List</h2>
          <p className="text-gray-600">Showing {filteredVehicles.length} vehicles total</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plate</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Model</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Capacity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Driver</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Online</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Seen</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-gray-500">
                    No vehicles found.
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((vehicle: Vehicle) => (
                  <tr key={vehicle._id}>
                    <td className="px-6 py-4 whitespace-nowrap font-medium">{vehicle.plate}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{vehicle.vehicle_model}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{vehicle.capacity} seats</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {vehicle.assigned_driver_id ? (
                          <div>
                            <div className="font-medium">
                              {vehicle.assigned_driver_id.first_name} {vehicle.assigned_driver_id.last_name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {vehicle.assigned_driver_id.email}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {vehicle.last_ping && vehicle.last_ping.lat && vehicle.last_ping.lng ? (
                          <div className="text-sm">
                            <div className="font-medium text-green-600">
                              📍 Location Available
                            </div>
                            <div className="text-gray-500">
                              {vehicle.last_ping.lat.toFixed(4)}, {vehicle.last_ping.lng.toFixed(4)}
                            </div>
                          </div>
                        ) : (
                          <div className="text-sm">
                            <div className="font-medium text-gray-500">
                              📍 No Location
                            </div>
                            <div className="text-gray-400">
                              Waiting for GPS
                            </div>
                          </div>
                        )}
                      </td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(vehicle.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {isOnline(vehicle) ? (
                          <Wifi className="h-4 w-4 text-green-600" />
                        ) : (
                          <WifiOff className="h-4 w-4 text-gray-400" />
                        )}
                        <span className={isOnline(vehicle) ? 'text-green-600' : 'text-gray-500'}>
                          {isOnline(vehicle) ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="text-sm">{getLastSeenText(vehicle)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(vehicle)}
                          className="text-blue-600 hover:text-blue-900 p-1"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(vehicle)}
                          className="text-red-600 hover:text-red-900 p-1"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Vehicle Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-lg font-semibold mb-4">Add New Vehicle</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Plate *</label>
                <input
                  type="text"
                  placeholder="34 ABC 123"
                  value={formData.plate}
                  onChange={(e) => setFormData({ ...formData, plate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Model *</label>
                <input
                  type="text"
                  placeholder="Mercedes Sprinter"
                  value={formData.vehicle_model}
                  onChange={(e) => setFormData({ ...formData, vehicle_model: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacity *</label>
                <input
                  type="number"
                  min="1"
                  placeholder="16"
                  value={formData.capacity || ''}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Device ID</label>
                <input
                  type="text"
                  placeholder="device123"
                  value={formData.device_id}
                  onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              {/* Initial Location */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="41.0082"
                    value={formData.lat || ''}
                    onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="28.9784"
                    value={formData.lng || ''}
                    onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="text-xs text-gray-500">
                💡 Default location is set to Istanbul. You can set a specific location for this vehicle.
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assigned Driver</label>
                <select
                  value={formData.assigned_driver_id}
                  onChange={(e) => setFormData({ ...formData, assigned_driver_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">No Driver Assigned</option>
                  {drivers.map((driver) => (
                    <option key={driver._id} value={driver._id}>
                      {driver.first_name} {driver.last_name} - {driver.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select 
                  value={formData.status} 
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' | 'maintenance' | 'retired' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Add Vehicle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Vehicle Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Edit Vehicle</h2>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setSelectedVehicle(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Plate Number *
                  </label>
                  <input
                    type="text"
                    value={formData.plate}
                    onChange={(e) => setFormData({ ...formData, plate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 34ABC123"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vehicle Model *
                  </label>
                  <input
                    type="text"
                    value={formData.vehicle_model}
                    onChange={(e) => setFormData({ ...formData, vehicle_model: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Mercedes Sprinter"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Capacity *
                  </label>
                  <input
                    type="number"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Number of seats"
                    min="1"
                    max="50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Device ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.device_id}
                    onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="GPS device identifier"
                  />
                </div>
                
                {/* Initial Location */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="41.0082"
                      value={formData.lat || ''}
                      onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="28.9784"
                      value={formData.lng || ''}
                      onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="text-xs text-gray-500">
                  💡 Update the vehicle&apos;s initial location if needed.
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assigned Driver (Optional)
                  </label>
                  <select
                    value={formData.assigned_driver_id}
                    onChange={(e) => setFormData({ ...formData, assigned_driver_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">No Driver Assigned</option>
                    {drivers.map((driver) => (
                      <option key={driver._id} value={driver._id}>
                        {driver.first_name} {driver.last_name} - {driver.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' | 'maintenance' | 'retired' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-2 p-6 border-t border-gray-200">
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setSelectedVehicle(null);
                  resetForm();
                }}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                disabled={!formData.plate || !formData.vehicle_model || !formData.capacity}
              >
                Update Vehicle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && selectedVehicle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-lg font-semibold mb-4">Delete Vehicle</h2>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this vehicle? This action cannot be undone.
            </p>
            <div className="bg-gray-50 p-3 rounded mb-4">
              <p><strong>Plate:</strong> {selectedVehicle.plate}</p>
              <p><strong>Model:</strong> {selectedVehicle.vehicle_model}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </Layout>
  );
}