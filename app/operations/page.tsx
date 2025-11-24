'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import OperationWizard from '@/components/forms/OperationWizard';
import { operationsService } from '@/lib/services/operationsService';
import { Operation } from '@/types';
import { Eye, Edit, Trash2, Plus, Users } from 'lucide-react';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function Operations() {
  const { on, off } = useWebSocket();
  const [activeTab, setActiveTab] = useState('today');
  const [operations, setOperations] = useState<Operation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedOperation, setSelectedOperation] = useState<Operation | null>(null);
  const [editFormData, setEditFormData] = useState({
    tour_name: '',
    date: '',
    start_time: '',
    total_pax: 0,
    status: 'planned' as Operation['status']
  });

  const refreshOperations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let operationsData: Operation[] = [];
      
      if (activeTab === 'today') {
        // Get today's operations by filtering all operations
        const allOps = await operationsService.getAll();
        const today = new Date().toISOString().split('T')[0];
        operationsData = allOps.filter(op => {
          const opDate = op.date.split('T')[0];
          return opDate === today;
        });
      } else if (activeTab === 'tomorrow') {
        // Get tomorrow's operations by filtering all operations
        const allOps = await operationsService.getAll();
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];
        operationsData = allOps.filter(op => {
          const opDate = op.date.split('T')[0];
          return opDate === tomorrowStr;
        });
      } else {
        operationsData = await operationsService.getAll();
      }

      setOperations(operationsData);
    } catch (err) {
      console.error('Operations fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load operations');
      setOperations([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    refreshOperations();
  }, [refreshOperations]);

  // WebSocket real-time updates
  useEffect(() => {
    // Backend event handler for operation:update
    const handleOperationUpdated = (operation: Operation) => {
      setOperations(prev => 
        prev.map(op => op._id === operation._id ? operation : op)
      );
      toast.success(`Operation updated: ${operation.tour_name}`);
    };

    // Listen to backend exact event names
    on('operation:update', handleOperationUpdated);

    return () => {
      off('operation:update', handleOperationUpdated);
    };
  }, [on, off]);

  const getStatusColor = (status: Operation['status']) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'planned':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleStatusChange = async (operationId: string, newStatus: Operation['status']) => {
    try {
      await operationsService.updateStatus(operationId, newStatus);
      // Refresh operations after status update
      const updatedOperations = operations.map(op => 
        op._id === operationId ? { ...op, status: newStatus } : op
      );
      setOperations(updatedOperations);
      toast.success(`Operation status updated to ${newStatus}`);
    } catch (error: unknown) {
      console.error('Status update error:', error);
      
      // Handle different error types
      let errorMessage = 'Failed to update operation status. Please try again.';
      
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

  const handleCreateSuccess = () => {
    refreshOperations(); // Refresh the list after successful creation
  };

  const handleEditOperation = (operation: Operation) => {
    setSelectedOperation(operation);
    setEditFormData({
      tour_name: operation.tour_name,
      date: operation.date.split('T')[0],
      start_time: new Date(operation.start_time).toTimeString().slice(0, 5),
      total_pax: operation.total_pax,
      status: operation.status
    });
    setShowEditModal(true);
  };

  const handleDeleteOperation = (operation: Operation) => {
    setSelectedOperation(operation);
    setShowDeleteModal(true);
  };

  const confirmDeleteOperation = async () => {
    if (!selectedOperation) return;
    
    try {
      await operationsService.delete(selectedOperation._id);
      await refreshOperations();
      setShowDeleteModal(false);
      setSelectedOperation(null);
      toast.success('Operation deleted successfully!');
    } catch (error: unknown) {
      console.error('Error deleting operation:', error);
      
      let errorMessage = 'Failed to delete operation. Please try again.';
      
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

  const handleUpdateOperation = async () => {
    if (!selectedOperation) return;
    
    try {
      const updateData = {
        tour_name: editFormData.tour_name,
        date: editFormData.date,
        start_time: new Date(`${editFormData.date}T${editFormData.start_time}`).toISOString(),
        total_pax: editFormData.total_pax,
        status: editFormData.status
      };
      
      await operationsService.update(selectedOperation._id, updateData);
      await refreshOperations();
      setShowEditModal(false);
      setSelectedOperation(null);
      toast.success('Operation updated successfully!');
    } catch (error: unknown) {
      console.error('Error updating operation:', error);
      
      let errorMessage = 'Failed to update operation. Please try again.';
      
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

  const closeModals = () => {
    setShowViewModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setSelectedOperation(null);
  };

  if (loading) {
    return (
      <ProtectedRoute requiredPermission="canViewOperations">
        <Layout>
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-xl">Loading operations...</div>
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
                <h1 className="text-3xl font-bold text-gray-900">Operations Management</h1>
                <p className="mt-2 text-gray-600">Plan and track your fleet operations</p>
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Create Operation
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-red-800">
                    <strong>Connection Error:</strong> {error}. Please check if the backend server is running.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="mb-6">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                <button
                  onClick={() => setActiveTab('today')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'today'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Today
                </button>
                <button
                  onClick={() => setActiveTab('tomorrow')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'tomorrow'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Tomorrow
                </button>
                <button
                  onClick={() => setActiveTab('all')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'all'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  All Operations
                </button>
              </nav>
            </div>
          </div>

          {/* Operations List */}
          {operations.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center">
              <div className="text-gray-500 mb-4">
                {error ? 'Unable to load operations' : 'No operations found for this period'}
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Create First Operation
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Operation
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vehicle & Driver
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Schedule
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Passengers
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {operations.map((operation) => (
                      <tr key={operation._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {operation.tour_name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {operation.code}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm text-gray-900">
                              {(operation.vehicle_id && typeof operation.vehicle_id === 'object')
                                ? `${operation.vehicle_id.vehicle_model} - ${operation.vehicle_id.plate}`
                                : 'No vehicle assigned'
                              }
                            </div>
                            <div className="text-sm text-gray-500">
                              Driver: {(operation.driver_id && typeof operation.driver_id === 'object')
                                ? `${operation.driver_id.first_name} ${operation.driver_id.last_name}`
                                : 'Not assigned'
                              }
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm text-gray-900">
                              {new Date(operation.start_time).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </div>
                            <div className="text-sm text-gray-500">
                              {new Date(operation.start_time).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {operation.checked_in_count}/{operation.total_pax}
                          </div>
                          <div className="text-sm text-gray-500">
                            {operation.checked_in_count === operation.total_pax ? 'Complete' : 'Pending'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <select
                            value={operation.status}
                            onChange={(e) => handleStatusChange(operation._id, e.target.value as Operation['status'])}
                            className={`text-sm font-medium rounded-full px-3 py-1 ${getStatusColor(operation.status)}`}
                          >
                            <option value="planned">Planned</option>
                            <option value="active">Active</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <Link 
                              href={`/passengers?operation=${operation._id}`}
                              className="text-green-600 hover:text-green-900 flex items-center gap-1 text-sm"
                              title="Manage Passengers"
                            >
                              <Users className="h-4 w-4" />
                              Passengers
                            </Link>
                            <Link 
                              href={`/operations/${operation._id}`}
                              className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                              Details
                            </Link>
                            <button 
                              onClick={() => handleEditOperation(operation)}
                              className="text-gray-600 hover:text-gray-900 flex items-center gap-1"
                              title="Edit Operation"
                            >
                              <Edit className="h-4 w-4" />
                              Edit
                            </button>
                            <button 
                              onClick={() => handleDeleteOperation(operation)}
                              className="text-red-600 hover:text-red-900 flex items-center gap-1"
                              title="Delete Operation"
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Create Operation Wizard */}
          <OperationWizard
            isOpen={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSuccess={handleCreateSuccess}
          />

          {/* View Operation Modal */}
          {showViewModal && selectedOperation && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Operation Details</h2>
                  <button
                    onClick={closeModals}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Operation Code</label>
                      <p className="mt-1 text-sm text-gray-900">{selectedOperation.code}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Tour Name</label>
                      <p className="mt-1 text-sm text-gray-900">{selectedOperation.tour_name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Date</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {new Date(selectedOperation.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Start Time</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {new Date(selectedOperation.start_time).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Vehicle</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {(selectedOperation.vehicle_id && typeof selectedOperation.vehicle_id === 'object')
                          ? `${selectedOperation.vehicle_id.vehicle_model} - ${selectedOperation.vehicle_id.plate}`
                          : 'No vehicle assigned'
                        }
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Driver</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {(selectedOperation.driver_id && typeof selectedOperation.driver_id === 'object')
                          ? `${selectedOperation.driver_id.first_name} ${selectedOperation.driver_id.last_name}`
                          : 'Not assigned'
                        }
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Guide</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {(selectedOperation.guide_id && typeof selectedOperation.guide_id === 'object')
                          ? `${selectedOperation.guide_id.first_name} ${selectedOperation.guide_id.last_name}`
                          : 'Not assigned'
                        }
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Passengers</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {selectedOperation.checked_in_count}/{selectedOperation.total_pax}
                        <span className="ml-2 text-gray-500">
                          ({selectedOperation.checked_in_count === selectedOperation.total_pax ? 'Complete' : 'Pending'})
                        </span>
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Status</label>
                      <p className="mt-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedOperation.status)}`}>
                          {selectedOperation.status.charAt(0).toUpperCase() + selectedOperation.status.slice(1)}
                        </span>
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Created</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {new Date(selectedOperation.created_at).toLocaleDateString('en-US')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end p-6 border-t border-gray-200">
                  <button
                    onClick={closeModals}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Operation Modal */}
          {showEditModal && selectedOperation && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Edit Operation</h2>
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
                        Tour Name *
                      </label>
                      <input
                        type="text"
                        value={editFormData.tour_name}
                        onChange={(e) => setEditFormData({ ...editFormData, tour_name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        value={editFormData.date}
                        onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Start Time *
                      </label>
                      <input
                        type="time"
                        value={editFormData.start_time}
                        onChange={(e) => setEditFormData({ ...editFormData, start_time: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Total Passengers *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editFormData.total_pax}
                        onChange={(e) => setEditFormData({ ...editFormData, total_pax: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Status *
                      </label>
                      <select
                        value={editFormData.status}
                        onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as Operation['status'] })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="planned">Planned</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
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
                    onClick={handleUpdateOperation}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    disabled={!editFormData.tour_name || !editFormData.date || !editFormData.start_time}
                  >
                    Update Operation
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Operation Modal */}
          {showDeleteModal && selectedOperation && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Delete Operation</h2>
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
                    Are you sure you want to delete this operation? This action cannot be undone.
                  </p>
                  <div className="bg-gray-50 p-4 rounded-md">
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">{selectedOperation.tour_name}</div>
                      <div className="text-gray-600">Code: {selectedOperation.code}</div>
                      <div className="text-gray-600">
                        Date: {new Date(selectedOperation.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </div>
                      <div className="text-gray-600">
                        Status: <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedOperation.status)}`}>
                          {selectedOperation.status.charAt(0).toUpperCase() + selectedOperation.status.slice(1)}
                        </span>
                      </div>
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
                    onClick={confirmDeleteOperation}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                  >
                    Delete Operation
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