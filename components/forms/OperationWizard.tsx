'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { vehiclesService } from '@/lib/services/vehiclesService';
import { usersService } from '@/lib/services/usersService';
import { operationsService } from '@/lib/services/operationsService';
import { CreateOperationDTO, Vehicle, User } from '@/types';

interface OperationWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface WizardData {
  // Step 1: Operation Info
  tour_name: string;
  date: string;
  start_time: string;
  end_time?: string;
  description?: string;
  total_pax: number;
  
  // Step 2: Vehicle Selection
  vehicle_id: string | null;
  
  // Step 3: Driver Selection
  driver_id: string | null;
  
  // Step 4: Guide Selection
  guide_id: string | null;
}

export default function OperationWizard({ isOpen, onClose, onSuccess }: OperationWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // API Data
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<User[]>([]);
  const [guides, setGuides] = useState<User[]>([]);

  // Wizard Data
  const [wizardData, setWizardData] = useState<WizardData>({
    tour_name: '',
    date: new Date().toISOString().split('T')[0],
    start_time: '',
    end_time: '',
    description: '',
    total_pax: 1,
    vehicle_id: null,
    driver_id: null,
    guide_id: null,
  });

  // Modal açıldığında paralel API call'ları - senin önerdiğin yaklaşım
  useEffect(() => {
    if (isOpen) {
      setDataLoading(true);
      setError(null);
      
      Promise.all([
        vehiclesService.getActive(),
        usersService.getDrivers(),
        usersService.getGuides()
      ]).then(([vehiclesData, driversData, guidesData]) => {
        setVehicles(vehiclesData);
        setDrivers(driversData);
        setGuides(guidesData);
        setDataLoading(false);
      }).catch((err) => {
        console.error('Data fetch error:', err);
        setError('Failed to load data. Please try again.');
        setDataLoading(false);
      });
    }
  }, [isOpen]);

  const steps = [
    { id: 1, name: 'Operation Info', description: 'Basic tour information' },
    { id: 2, name: 'Vehicle Selection', description: 'Choose vehicle' },
    { id: 3, name: 'Driver Selection', description: 'Assign driver' },
    { id: 4, name: 'Guide Selection', description: 'Assign guide (optional)' },
  ];

  const updateWizardData = (field: keyof WizardData, value: string | number | null) => {
    // If selecting a vehicle, auto-select its assigned driver
    if (field === 'vehicle_id' && typeof value === 'string' && value) {
      const selectedVehicle = vehicles.find(v => v._id === value);
      if (selectedVehicle?.assigned_driver_id?._id) {
        setWizardData(prev => ({
          ...prev,
          vehicle_id: value,
          driver_id: selectedVehicle.assigned_driver_id!._id
        }));
      } else {
        // Clear driver if vehicle has no assigned driver
        setWizardData(prev => ({
          ...prev,
          vehicle_id: value,
          driver_id: null
        }));
      }
    } else {
      setWizardData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const canGoToNextStep = () => {
    switch (currentStep) {
      case 1:
        return wizardData.tour_name.trim() !== '' && 
               wizardData.date !== '' && 
               wizardData.start_time !== '' &&
               wizardData.total_pax > 0;
      case 2:
        return wizardData.vehicle_id !== null;
      case 3:
        return wizardData.driver_id !== null;
      case 4:
        return true; // Guide is optional
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (canGoToNextStep() && currentStep < 4) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      // Combine date and time for start_time
      const startDateTime = new Date(`${wizardData.date}T${wizardData.start_time}`);
      
      const operationData: CreateOperationDTO = {
        tour_name: wizardData.tour_name,
        date: wizardData.date,
        start_time: startDateTime.toISOString(),
        vehicle_id: wizardData.vehicle_id,
        driver_id: wizardData.driver_id,
        guide_id: wizardData.guide_id,
        total_pax: wizardData.total_pax,
        status: 'planned',
        route: []
      };

      await operationsService.create(operationData);
      
      // Reset wizard
      setCurrentStep(1);
      setWizardData({
        tour_name: '',
        date: new Date().toISOString().split('T')[0],
        start_time: '',
        end_time: '',
        description: '',
        total_pax: 1,
        vehicle_id: null,
        driver_id: null,
        guide_id: null,
      });
      
      toast.success('Operation created successfully!');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error('Error creating operation:', err);
      
      // Handle different error types
      let errorMessage = 'Failed to create operation. Please try again.';
      
      if (err && typeof err === 'object' && 'response' in err) {
        // Axios error with response
        const axiosError = err as { response?: { data?: { error?: string; message?: string } }; message?: string };
        if (axiosError.response?.data?.error) {
          errorMessage = axiosError.response.data.error;
        } else if (axiosError.response?.data?.message) {
          errorMessage = axiosError.response.data.message;
        } else if (axiosError.message) {
          errorMessage = axiosError.message;
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }
      
      toast.error(errorMessage);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Create New Operation</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-6 py-4 border-b border-gray-200">
          <nav className="flex justify-between">
            {steps.map((step) => (
              <div key={step.id} className="flex flex-col items-center">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                  currentStep >= step.id 
                    ? 'bg-blue-600 border-blue-600 text-white' 
                    : 'border-gray-300 text-gray-500'
                }`}>
                  {currentStep > step.id ? (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <span className="text-sm font-medium">{step.id}</span>
                  )}
                </div>
                <div className="mt-2 text-center">
                  <div className="text-sm font-medium text-gray-900">{step.name}</div>
                  <div className="text-xs text-gray-500">{step.description}</div>
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {dataLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-lg text-gray-600">Loading data...</div>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          ) : (
            <>
              {/* Step 1: Operation Info */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900">Operation Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tour Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={wizardData.tour_name}
                        onChange={(e) => updateWizardData('tour_name', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Airport Transfer"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={wizardData.date}
                        onChange={(e) => updateWizardData('date', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Start Time *
                      </label>
                      <input
                        type="time"
                        required
                        value={wizardData.start_time}
                        onChange={(e) => updateWizardData('start_time', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        End Time (Optional)
                      </label>
                      <input
                        type="time"
                        value={wizardData.end_time || ''}
                        onChange={(e) => updateWizardData('end_time', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Total Passengers *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        max="50"
                        value={wizardData.total_pax}
                        onChange={(e) => updateWizardData('total_pax', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={wizardData.description || ''}
                        onChange={(e) => updateWizardData('description', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Additional notes about the operation"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Vehicle Selection */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900">Select Vehicle</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {vehicles.map((vehicle) => (
                      <div
                        key={vehicle._id}
                        onClick={() => updateWizardData('vehicle_id', vehicle._id)}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                          wizardData.vehicle_id === vehicle._id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-lg font-semibold text-gray-900">
                          {vehicle.vehicle_model}
                        </div>
                        <div className="text-md text-gray-600">{vehicle.plate}</div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {vehicle.capacity} Seats
                          </span>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            vehicle.status === 'active' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {vehicle.status}
                          </span>
                        </div>
                        {vehicle.assigned_driver_id && (
                          <div className="mt-2 pt-2 border-t border-gray-200">
                            <div className="text-xs text-gray-500">Assigned Driver:</div>
                            <div className="text-sm font-medium text-blue-600">
                              {vehicle.assigned_driver_id.first_name} {vehicle.assigned_driver_id.last_name}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {vehicles.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No active vehicles found
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Driver Selection */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">Select Driver</h3>
                    {wizardData.vehicle_id && (() => {
                      const selectedVehicle = vehicles.find(v => v._id === wizardData.vehicle_id);
                      if (selectedVehicle?.assigned_driver_id) {
                        return (
                          <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                            <p className="text-sm text-blue-800">
                              <strong>Auto-selected:</strong> This vehicle is assigned to {selectedVehicle.assigned_driver_id.first_name} {selectedVehicle.assigned_driver_id.last_name}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                  
                  <div className="space-y-3">
                    {drivers.map((driver) => (
                      <div
                        key={driver._id}
                        onClick={() => updateWizardData('driver_id', driver._id)}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                          wizardData.driver_id === driver._id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-lg font-semibold text-gray-900">
                              {driver.first_name} {driver.last_name}
                            </div>
                            <div className="text-sm text-gray-600">{driver.email}</div>
                            <div className="text-sm text-gray-500">{driver.phone}</div>
                          </div>
                          <div className="flex items-center">
                            {wizardData.driver_id === driver._id && (
                              <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {drivers.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No drivers found
                    </div>
                  )}
                </div>
              )}

              {/* Step 4: Guide Selection */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-900">Select Guide (Optional)</h3>
                  
                  <div className="mb-4">
                    <button
                      onClick={() => updateWizardData('guide_id', null)}
                      className={`p-4 border-2 rounded-lg w-full text-left transition-colors ${
                        wizardData.guide_id === null
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-semibold text-gray-900">No Guide Required</span>
                        {wizardData.guide_id === null && (
                          <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {guides.map((guide) => (
                      <div
                        key={guide._id}
                        onClick={() => updateWizardData('guide_id', guide._id)}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                          wizardData.guide_id === guide._id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-lg font-semibold text-gray-900">
                              {guide.first_name} {guide.last_name}
                            </div>
                            <div className="text-sm text-gray-600">{guide.email}</div>
                            <div className="text-sm text-gray-500">{guide.phone}</div>
                          </div>
                          <div className="flex items-center">
                            {wizardData.guide_id === guide._id && (
                              <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {guides.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No guides available
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-gray-200">
          <div className="flex space-x-3">
            {currentStep > 1 && (
              <button
                onClick={handlePrevious}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                Previous
              </button>
            )}
          </div>

          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            >
              Cancel
            </button>
            
            {currentStep < 4 ? (
              <button
                onClick={handleNext}
                disabled={!canGoToNextStep()}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-md transition-colors"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-green-400 rounded-md transition-colors"
              >
                {loading ? 'Creating...' : 'Create Operation'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}