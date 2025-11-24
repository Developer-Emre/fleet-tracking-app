'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import toast from 'react-hot-toast';
import { Plus, Search, Edit, Trash2, CheckCircle, Clock, XCircle, QrCode } from 'lucide-react';
import { passengersService } from '@/lib/services/passengersService';
import { operationsService } from '@/lib/services/operationsService';
import { Passenger, CreatePassengerDTO, Operation } from '@/types';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function PassengersPage() {
  const { on, off } = useWebSocket();
  const searchParams = useSearchParams();
  const operationId = searchParams?.get('operation');

  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'waiting' | 'checked_in' | 'no_show'>('all');
  
  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [selectedPassenger, setSelectedPassenger] = useState<Passenger | null>(null);

  const [formData, setFormData] = useState<CreatePassengerDTO>({
    name: '',
    phone: '',
    email: '',
    seat_no: '',
    operation_id: operationId || '',
    notes: ''
  });

  useEffect(() => {
    if (operationId) {
      loadData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operationId]);

  // WebSocket real-time updates for passengers
  useEffect(() => {
    if (!operationId) return;

    const handlePassengerCheckedIn = (passenger: Passenger) => {
      if (passenger.operation_id === operationId) {
        setPassengers(prev => 
          prev.map(p => p._id === passenger._id ? passenger : p)
        );
        toast.success(`${passenger.name} checked in successfully!`);
      }
    };

    // Listen to backend exact event names only
    on('pax:checkin', handlePassengerCheckedIn);

    return () => {
      off('pax:checkin', handlePassengerCheckedIn);
    };
  }, [operationId, on, off]);

  const loadData = async () => {
    if (!operationId) return;
    
    try {
      setLoading(true);
      const [passengersData, operationData] = await Promise.all([
        passengersService.getByOperation(operationId),
        operationsService.getById(operationId)
      ]);
      
      setPassengers(passengersData);
      setOperation(operationData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load passengers data');
    } finally {
      setLoading(false);
    }
  };

  const filteredPassengers = passengers.filter((passenger: Passenger) => {
    const matchesSearch = 
      passenger.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      passenger.pax_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (passenger.phone && passenger.phone.includes(searchTerm)) ||
      (passenger.seat_no && passenger.seat_no.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || passenger.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      waiting: { text: 'Waiting', className: 'bg-yellow-100 text-yellow-800', icon: Clock },
      checked_in: { text: 'Checked In', className: 'bg-green-100 text-green-800', icon: CheckCircle },
      no_show: { text: 'No Show', className: 'bg-red-100 text-red-800', icon: XCircle }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.waiting;
    const Icon = config.icon;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.text}
      </span>
    );
  };

  const handleCreatePassenger = async () => {
    try {
      if (!operationId) {
        toast.error('Operation ID is required');
        return;
      }

      const createData: CreatePassengerDTO = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        seat_no: formData.seat_no,
        operation_id: operationId,
        notes: formData.notes
      };
      
      await passengersService.create(createData);
      await loadData();
      setShowCreateModal(false);
      resetForm();
      toast.success('Passenger added successfully!');
    } catch (error) {
      console.error('Error creating passenger:', error);
      
      let errorMessage = 'Failed to add passenger. Please try again.';
      
      if (error?.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    }
  };

  const handleEditPassenger = (passenger: Passenger) => {
    setSelectedPassenger(passenger);
    setFormData({
      name: passenger.name,
      phone: passenger.phone || '',
      email: passenger.email || '',
      seat_no: passenger.seat_no || '',
      operation_id: operationId || '',
      notes: passenger.notes || ''
    });
    setShowEditModal(true);
  };

  const handleUpdatePassenger = async () => {
    if (!selectedPassenger) return;
    
    try {
      await passengersService.update(selectedPassenger._id, formData);
      await loadData();
      setShowEditModal(false);
      setSelectedPassenger(null);
      resetForm();
      toast.success('Passenger updated successfully!');
    } catch (error) {
      console.error('Error updating passenger:', error);
      
      let errorMessage = 'Failed to update passenger. Please try again.';
      
      if (error && typeof error === 'object' && 'response' in error) {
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

  const handleDeletePassenger = (passenger: Passenger) => {
    setSelectedPassenger(passenger);
    setShowDeleteModal(true);
  };

  const confirmDeletePassenger = async () => {
    if (!selectedPassenger) return;
    
    try {
      await passengersService.delete(selectedPassenger._id);
      await loadData();
      setShowDeleteModal(false);
      setSelectedPassenger(null);
      toast.success('Passenger deleted successfully!');
    } catch (error) {
      console.error('Error deleting passenger:', error);
      
      let errorMessage = 'Failed to delete passenger. Please try again.';
      
      if (error && typeof error === 'object' && 'response' in error) {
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

  const handleCheckInPassenger = (passenger: Passenger) => {
    setSelectedPassenger(passenger);
    setShowCheckInModal(true);
  };

  const confirmCheckIn = async () => {
    if (!selectedPassenger) return;
    
    try {
      const checkInData = {
        method: 'manual' as const,
        eventId: `checkin-${selectedPassenger._id}-${Date.now()}`
      };
      
      await passengersService.checkIn(selectedPassenger._id, checkInData);
      await loadData();
      setShowCheckInModal(false);
      setSelectedPassenger(null);
      toast.success('Passenger checked in successfully!');
    } catch (error) {
      console.error('Error checking in passenger:', error);
      
      let errorMessage = 'Failed to check in passenger. Please try again.';
      
      if (error && typeof error === 'object' && 'response' in error) {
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

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      seat_no: '',
      operation_id: operationId || '',
      notes: ''
    });
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setShowCheckInModal(false);
    setSelectedPassenger(null);
  };

  const stats = passengers.reduce((acc, passenger) => {
    acc.total++;
    if (passenger.status === 'checked_in') acc.checked_in++;
    else if (passenger.status === 'waiting') acc.waiting++;
    else if (passenger.status === 'no_show') acc.no_show++;
    return acc;
  }, { total: 0, checked_in: 0, waiting: 0, no_show: 0 });

  if (!operationId) {
    return (
      <ProtectedRoute requiredPermission="canViewOperations">
        <Layout>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900 mb-4">Passengers Management</h1>
              <p className="text-gray-600">Please select an operation to view passengers.</p>
            </div>
          </div>
        </Layout>
      </ProtectedRoute>
    );
  }

  if (loading) {
    return (
      <ProtectedRoute requiredPermission="canViewOperations">
        <Layout>
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-xl">Loading passengers...</div>
          </div>
        </Layout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requiredPermission="canViewOperations">
      <Layout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Page Header */}
          <div className="mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Passengers Management</h1>
                <p className="mt-2 text-gray-600">
                  Operation: <span className="font-medium">{operation?.tour_name}</span> ({operation?.code})
                </p>
              </div>
              <button
                onClick={() => {
                  resetForm(); // Yeni ID generate et
                  setShowCreateModal(true);
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Passenger
              </button>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid gap-4 md:grid-cols-4 mb-6">
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-gray-600">Total Passengers</div>
            </div>
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-2xl font-bold text-green-600">{stats.checked_in}</div>
              <div className="text-gray-600">Checked In</div>
            </div>
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-2xl font-bold text-yellow-600">{stats.waiting}</div>
              <div className="text-gray-600">Waiting</div>
            </div>
            <div className="bg-white shadow rounded-lg p-6">
              <div className="text-2xl font-bold text-red-600">{stats.no_show}</div>
              <div className="text-gray-600">No Show</div>
            </div>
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
                    placeholder="Search by name, ID, phone or seat..."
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
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All</option>
                  <option value="waiting">Waiting</option>
                  <option value="checked_in">Checked In</option>
                  <option value="no_show">No Show</option>
                </select>
              </div>
            </div>
          </div>

          {/* Passengers Table */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium">Passenger List</h2>
              <p className="text-gray-600">Showing {filteredPassengers.length} passengers</p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Passenger</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Seat</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-in Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPassengers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-gray-500">
                        No passengers found.
                      </td>
                    </tr>
                  ) : (
                    filteredPassengers.map((passenger: Passenger) => (
                      <tr key={passenger._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{passenger.name}</div>
                            <div className="text-sm text-gray-500">ID: {passenger.pax_id}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            {passenger.phone && (
                              <div className="text-sm text-gray-900">{passenger.phone}</div>
                            )}
                            {passenger.email && (
                              <div className="text-sm text-gray-500">{passenger.email}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {passenger.seat_no || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(passenger.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {passenger.checked_in_at ? 
                            new Date(passenger.checked_in_at).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : '-'
                          }
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            {passenger.status === 'waiting' && (
                              <button
                                onClick={() => handleCheckInPassenger(passenger)}
                                className="text-green-600 hover:text-green-900 p-1"
                                title="Check In"
                              >
                                <QrCode className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              onClick={() => handleEditPassenger(passenger)}
                              className="text-blue-600 hover:text-blue-900 p-1"
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePassenger(passenger)}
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

          {/* Create Passenger Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Add New Passenger</h2>
                  <button
                    onClick={closeModals}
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
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., John Doe"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., +1 234 567 8900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., john@example.com"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Seat Number
                      </label>
                      <input
                        type="text"
                        value={formData.seat_no}
                        onChange={(e) => setFormData({ ...formData, seat_no: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., A1, 12, etc."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Notes
                      </label>
                      <textarea
                        rows={3}
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Additional notes..."
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 p-6 border-t border-gray-200">
                  <button
                    onClick={closeModals}
                    className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreatePassenger}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    disabled={!formData.name}
                  >
                    Add Passenger
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Passenger Modal */}
          {showEditModal && selectedPassenger && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Edit Passenger</h2>
                  <button
                    onClick={closeModals}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="p-6">
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-3 rounded-md">
                      <div className="text-sm text-gray-600">Passenger ID</div>
                      <div className="text-sm font-medium text-gray-900">{selectedPassenger.pax_id}</div>
                      <div className="text-xs text-gray-500 mt-1">Auto-generated, cannot be changed</div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Seat Number
                      </label>
                      <input
                        type="text"
                        value={formData.seat_no}
                        onChange={(e) => setFormData({ ...formData, seat_no: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Notes
                      </label>
                      <textarea
                        rows={3}
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 p-6 border-t border-gray-200">
                  <button
                    onClick={closeModals}
                    className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpdatePassenger}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    disabled={!formData.name}
                  >
                    Update Passenger
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Passenger Modal */}
          {showDeleteModal && selectedPassenger && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Delete Passenger</h2>
                  <button
                    onClick={closeModals}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="p-6">
                  <p className="text-gray-600 mb-4">
                    Are you sure you want to delete this passenger? This action cannot be undone.
                  </p>
                  <div className="bg-gray-50 p-4 rounded-md">
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">{selectedPassenger.name}</div>
                      <div className="text-gray-600">ID: {selectedPassenger.pax_id}</div>
                      <div className="text-gray-600">Status: {selectedPassenger.status}</div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 p-6 border-t border-gray-200">
                  <button
                    onClick={closeModals}
                    className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeletePassenger}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                  >
                    Delete Passenger
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Check-In Passenger Modal */}
          {showCheckInModal && selectedPassenger && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Check-In Passenger</h2>
                  <button
                    onClick={closeModals}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="p-6">
                  <p className="text-gray-600 mb-4">
                    Confirm check-in for this passenger:
                  </p>
                  <div className="bg-blue-50 p-4 rounded-md">
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">{selectedPassenger.name}</div>
                      <div className="text-gray-600">ID: {selectedPassenger.pax_id}</div>
                      <div className="text-gray-600">Seat: {selectedPassenger.seat_no || 'Not assigned'}</div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 p-6 border-t border-gray-200">
                  <button
                    onClick={closeModals}
                    className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmCheckIn}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Check In
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Layout>
    </ProtectedRoute>
  );
}