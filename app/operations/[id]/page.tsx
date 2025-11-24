'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import GoogleMaps from '@/components/maps/GoogleMaps';
import { useWebSocket } from '@/hooks/useWebSocket';
import { operationsService } from '@/lib/services/operationsService';
import { passengersService } from '@/lib/services/passengersService';
import { vehiclesService } from '@/lib/services/vehiclesService';
import { Operation, Passenger, Vehicle } from '@/types';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, 
  Users, 
  MapPin, 
  Clock, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  Play,
  Square,
  RefreshCw
} from 'lucide-react';

export default function OperationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { on, off, emit, subscribeToOperation, unsubscribeFromOperation } = useWebSocket();
  
  const operationId = params?.id as string;
  
  // State
  const [operation, setOperation] = useState<Operation | null>(null);
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [vehicleLocation, setVehicleLocation] = useState<{
    lat: number;
    lng: number;
    heading?: number;
    speed?: number;
    timestamp: string;
  } | null>(null);
  const [vehicleRouteHistory, setVehicleRouteHistory] = useState<Array<{
    lat: number;
    lng: number;
    timestamp: string;
    speed?: number;
  }>>([]);
  const [previousVehicleLocation, setPreviousVehicleLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load operation data
  const loadOperationData = useCallback(async () => {
    if (!operationId) return;

    try {
      setLoading(true);
      setError(null);

      // Load operation details
      const operationData = await operationsService.getById(operationId);
      setOperation(operationData);

      // Load passengers for this operation
      const passengersData = await passengersService.getByOperation(operationId);
      setPassengers(passengersData);

      // Load vehicle details if vehicle is assigned
      if (operationData.vehicle_id) {
        console.log('Vehicle ID type:', typeof operationData.vehicle_id);
        console.log('Vehicle ID value:', operationData.vehicle_id);
        
        // Ensure vehicle_id is a string
        const vehicleId = typeof operationData.vehicle_id === 'object' 
          ? operationData.vehicle_id._id || operationData.vehicle_id.toString()
          : operationData.vehicle_id;
          
        console.log('Processed Vehicle ID:', vehicleId);
        
        const vehicleData = await vehiclesService.getById(vehicleId);
        setVehicle(vehicleData);
        
        // Set initial vehicle location if available
        if (vehicleData.last_ping && 
            typeof vehicleData.last_ping.lat === 'number' && 
            typeof vehicleData.last_ping.lng === 'number') {
          const initialLocation = {
            lat: vehicleData.last_ping.lat,
            lng: vehicleData.last_ping.lng,
            heading: vehicleData.last_ping.heading,
            speed: vehicleData.last_ping.speed,
            timestamp: vehicleData.last_seen || new Date().toISOString()
          };
          
          setVehicleLocation(initialLocation);
          
          // Initialize route history with current location
          setVehicleRouteHistory([{
            lat: vehicleData.last_ping.lat,
            lng: vehicleData.last_ping.lng,
            timestamp: vehicleData.last_seen || new Date().toISOString(),
            speed: vehicleData.last_ping.speed || 0
          }]);
        } else {
          // Vehicle henüz konum verisi yok - default Istanbul koordinatı
          console.warn(`Vehicle ${vehicleData.plate} has no location data yet`);
          toast(`📍 Araç ${vehicleData.plate} henüz konum verisi göndermiyor`, {
            duration: 5000,
            icon: 'ℹ️',
            style: {
              background: '#3B82F6',
              color: '#FFFFFF'
            }
          });
        }
      }

    } catch (error) {
      console.error('Error loading operation data:', error);
      setError('Failed to load operation details');
      toast.error('Failed to load operation details');
    } finally {
      setLoading(false);
    }
  }, [operationId]);

  // WebSocket event handlers
  const handleVehicleLocationUpdate = useCallback((data: {
    vehicleId: string;
    location: {
      lat: number;
      lng: number;
      heading?: number;
      speed?: number;
    };
    timestamp: string;
  }) => {
    if (!vehicle) return;
    
    // Handle both string IDs and ObjectIds
    const vehicleId = vehicle._id || vehicle.id;
    const dataVehicleId = data.vehicleId;
    
    console.log('Vehicle location update:', {
      receivedVehicleId: dataVehicleId,
      currentVehicleId: vehicleId,
      match: dataVehicleId === vehicleId
    });
    
    if (dataVehicleId === vehicleId || dataVehicleId === vehicleId?.toString()) {
      const newLocation = {
        lat: data.location.lat,
        lng: data.location.lng,
        heading: data.location.heading,
        speed: data.location.speed,
        timestamp: data.timestamp
      };
      
      // Store previous location for smooth animation
      if (vehicleLocation) {
        setPreviousVehicleLocation({
          lat: vehicleLocation.lat,
          lng: vehicleLocation.lng
        });
      }
      
      setVehicleLocation(newLocation);
      
      // Add to route history (keep last 100 points to avoid memory issues)
      setVehicleRouteHistory(prev => {
        const newHistory = [...prev, {
          lat: data.location.lat,
          lng: data.location.lng,
          timestamp: data.timestamp,
          speed: data.location.speed // Add speed for color coding
        }];
        
        // Keep only last 100 points for performance
        return newHistory.length > 100 ? newHistory.slice(-100) : newHistory;
      });
    }
  }, [vehicle, vehicleLocation]);

  const handlePassengerCheckIn = useCallback((data: {
    pax_id: string;
    name: string;
    operationId: string;
    checked_in_at: string;
  }) => {
    if (data.operationId === operationId) {
      setPassengers(prev => 
        prev.map(pax => 
          pax._id === data.pax_id 
            ? { ...pax, status: 'checked_in', checked_in_at: data.checked_in_at }
            : pax
        )
      );
      toast.success(`${data.name} checked in!`);
    }
  }, [operationId]);

  const handleOperationUpdate = useCallback((data: {
    operationId: string;
    checked_in_count: number;
    total_pax: number;
    progress: number;
  }) => {
    if (data.operationId === operationId) {
      setOperation(prev => prev ? {
        ...prev,
        checked_in_count: data.checked_in_count,
        total_pax: data.total_pax
      } : null);
    }
  }, [operationId]);

  // Setup WebSocket subscriptions
  useEffect(() => {
    if (operationId) {
      subscribeToOperation(operationId);
    }
    
    return () => {
      if (operationId) {
        unsubscribeFromOperation(operationId);
      }
    };
  }, [operationId, subscribeToOperation, unsubscribeFromOperation]);

  // Setup WebSocket event listeners
  useEffect(() => {
    on('vehicle:location', handleVehicleLocationUpdate);
    on('pax:checkin', handlePassengerCheckIn);
    on('operation:update', handleOperationUpdate);

    return () => {
      off('vehicle:location', handleVehicleLocationUpdate);
      off('pax:checkin', handlePassengerCheckIn);
      off('operation:update', handleOperationUpdate);
    };
  }, [on, off, handleVehicleLocationUpdate, handlePassengerCheckIn, handleOperationUpdate]);

  // Load data on mount
  useEffect(() => {
    loadOperationData();
  }, [loadOperationData]);

  // Prepare map data
  const mapVehicles = useMemo(() => {
    if (!vehicle || !vehicleLocation) return [];
    
    // Validate coordinates
    const isValidLat = (coord: unknown): coord is number => {
      return typeof coord === 'number' && 
             !isNaN(coord) &&
             coord >= -90 && coord <= 90;
    };
    
    const isValidLng = (coord: unknown): coord is number => {
      return typeof coord === 'number' && 
             !isNaN(coord) &&
             coord >= -180 && coord <= 180;
    };

    if (!isValidLat(vehicleLocation.lat) || !isValidLng(vehicleLocation.lng)) {
      console.warn('Invalid vehicle coordinates:', vehicleLocation);
      return [];
    }
    
    return [{
      id: vehicle._id || vehicle.id,
      plate: vehicle.plate,
      position: {
        lat: Number(vehicleLocation.lat),
        lng: Number(vehicleLocation.lng)
      },
      previousPosition: previousVehicleLocation ? {
        lat: Number(previousVehicleLocation.lat),
        lng: Number(previousVehicleLocation.lng)
      } : undefined,
      heading: vehicleLocation.heading ? Number(vehicleLocation.heading) : undefined,
      speed: vehicleLocation.speed ? Number(vehicleLocation.speed) : undefined,
      isOnline: Boolean(vehicle.is_online),
      routePath: vehicleRouteHistory.length > 0 ? vehicleRouteHistory : undefined
    }];
  }, [vehicle, vehicleLocation, vehicleRouteHistory, previousVehicleLocation]);

  const mapPassengers = useMemo(() => {
    return passengers.filter(pax => {
      // Validate passenger pickup coordinates
      const pickup = pax.pickup_point;
      return pickup && 
             typeof pickup.lat === 'number' && 
             typeof pickup.lng === 'number' && 
             !isNaN(pickup.lat) && 
             !isNaN(pickup.lng);
    }).map(pax => ({
      id: pax._id || pax.id,
      name: pax.name,
      pickup_point: {
        lat: Number(pax.pickup_point.lat),
        lng: Number(pax.pickup_point.lng),
        address: pax.pickup_point.address || 'Pickup Point'
      },
      status: pax.status
    }));
  }, [passengers]);

  // Calculate progress
  const progress = useMemo(() => {
    if (!operation || operation.total_pax === 0) return 0;
    return Math.round((operation.checked_in_count / operation.total_pax) * 100);
  }, [operation]);

  // Get map center
  const mapCenter = useMemo(() => {
    if (vehicleLocation && 
        typeof vehicleLocation.lat === 'number' && 
        typeof vehicleLocation.lng === 'number' &&
        !isNaN(vehicleLocation.lat) && 
        !isNaN(vehicleLocation.lng)) {
      return { 
        lat: Number(vehicleLocation.lat), 
        lng: Number(vehicleLocation.lng) 
      };
    }
    
    // Find first passenger with valid coordinates
    const validPassenger = passengers.find(p => 
      p.pickup_point && 
      typeof p.pickup_point.lat === 'number' && 
      typeof p.pickup_point.lng === 'number' &&
      !isNaN(p.pickup_point.lat) && 
      !isNaN(p.pickup_point.lng)
    );
    
    if (validPassenger) {
      return { 
        lat: Number(validPassenger.pickup_point.lat), 
        lng: Number(validPassenger.pickup_point.lng) 
      };
    }
    
    return { lat: 40.8986, lng: 29.3092 }; // Istanbul Transfer Airport area
  }, [vehicleLocation, passengers]);

  // Operation actions
  const startOperation = async () => {
    try {
      await operationsService.startOperation(operationId);
      toast.success('Operation started!');
      loadOperationData();
    } catch (error) {
      console.error('Error starting operation:', error);
      toast.error('Failed to start operation');
    }
  };

  const completeOperation = async () => {
    try {
      await operationsService.completeOperation(operationId);
      toast.success('Operation completed!');
      loadOperationData();
    } catch (error) {
      console.error('Error completing operation:', error);
      toast.error('Failed to complete operation');
    }
  };

  // Demo: Simulate realistic airport to nearby hospital route
  const simulateVehicleMovement = useCallback(() => {
    if (!vehicleLocation || !vehicle) return;

    // Istanbul Sabiha Gökçen Airport to Pendik Devlet Hastanesi (nearby hospital)
    const routePoints = [
      { lat: 40.8986, lng: 29.3092, speed: 0, description: "Transfer Airport - Starting Point" },
      { lat: 40.8995, lng: 29.3085, speed: 15, description: "Leaving airport parking" },
      { lat: 40.9015, lng: 29.3070, speed: 25, description: "Airport exit road" },
      { lat: 40.9035, lng: 29.3020, speed: 35, description: "Main connecting road" },
      { lat: 40.9055, lng: 29.2980, speed: 45, description: "D-100 highway access" },
      { lat: 40.9075, lng: 29.2940, speed: 50, description: "Highway - steady speed" },
      { lat: 40.9095, lng: 29.2900, speed: 40, description: "Traffic slowing down" },
      { lat: 40.9115, lng: 29.2860, speed: 30, description: "City approach - Pendik" },
      { lat: 40.9135, lng: 29.2820, speed: 25, description: "Hospital district entry" },
      { lat: 40.9145, lng: 29.2800, speed: 15, description: "Hospital street" },
      { lat: 40.9155, lng: 29.2785, speed: 10, description: "Emergency entrance approach" },
      { lat: 40.9165, lng: 29.2770, speed: 0, description: "Pendik Devlet Hastanesi - Arrived" }
    ];

    let step = 0;
    const maxSteps = routePoints.length;

    // Set initial position to airport
    const initialUpdate = {
      vehicleId: vehicle._id || vehicle.id,
      location: {
        lat: routePoints[0].lat,
        lng: routePoints[0].lng,
        heading: 45, // Northeast direction
        speed: routePoints[0].speed
      },
      timestamp: new Date().toISOString()
    };
    
    handleVehicleLocationUpdate(initialUpdate);

    const interval = setInterval(() => {
      if (step >= maxSteps - 1) {
        clearInterval(interval);
        toast.success('🏥 Nearby hospital arrival complete!', {
          duration: 4000,
          icon: '🚑'
        });
        return;
      }

      step++;
      const currentPoint = routePoints[step];
      
      // Calculate realistic heading based on movement direction
      const prevPoint = routePoints[step - 1];
      const heading = step > 0 ? 
        Math.atan2(currentPoint.lng - prevPoint.lng, currentPoint.lat - prevPoint.lat) * 180 / Math.PI + 90 : 
        45;

      const routeUpdate = {
        vehicleId: vehicle._id || vehicle.id,
        location: {
          lat: currentPoint.lat,
          lng: currentPoint.lng,
          heading: heading,
          speed: currentPoint.speed
        },
        timestamp: new Date().toISOString()
      };

      handleVehicleLocationUpdate(routeUpdate);
      
      // Show progress notifications for shorter route
      if (step === 2) {
        toast('✈️ Leaving airport area', { duration: 2000 });
      } else if (step === 5) {
        toast('🛣️ On highway - good speed', { duration: 2000 });
      } else if (step === 8) {
        toast('🏥 Entering Pendik hospital area', { duration: 2000 });
      } else if (step === 10) {
        toast('🚨 Approaching emergency entrance', { duration: 2000 });
      }

    }, 2500); // Faster updates for shorter route (2.5 seconds)

    toast.success('🚑 Short route: Airport → Nearby Hospital!', {
      duration: 4000,
      icon: '🛫'
    });
  }, [vehicleLocation, vehicle, handleVehicleLocationUpdate]);

  if (loading) {
    return (
      <ProtectedRoute>
        <Layout>
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p>Loading operation details...</p>
            </div>
          </div>
        </Layout>
      </ProtectedRoute>
    );
  }

  if (error || !operation) {
    return (
      <ProtectedRoute>
        <Layout>
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-4" />
              <p className="text-red-600">{error || 'Operation not found'}</p>
              <button 
                onClick={() => router.back()}
                className="mt-4 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Go Back
              </button>
            </div>
          </div>
        </Layout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => router.back()}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold">{operation.tour_name}</h1>
                <p className="text-gray-600">#{operation.code}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {operation.status === 'planned' && (
                <button
                  onClick={startOperation}
                  className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                >
                  <Play className="h-4 w-4" />
                  <span>Start Operation</span>
                </button>
              )}
              {operation.status === 'active' && (
                <button
                  onClick={completeOperation}
                  className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  <Square className="h-4 w-4" />
                  <span>Complete Operation</span>
                </button>
              )}
              
              {/* Demo button for testing realistic route tracking */}
              {vehicleLocation && (
                <button
                  onClick={simulateVehicleMovement}
                  className="flex items-center space-x-2 bg-purple-600 text-white px-3 py-2 rounded-lg hover:bg-purple-700 text-sm"
                  title="Demo: Airport to Hospital Emergency Route"
                >
                  🚑 Airport → Nearby Hospital
                </button>
              )}
              
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                operation.status === 'active' ? 'bg-green-100 text-green-800' :
                operation.status === 'planned' ? 'bg-blue-100 text-blue-800' :
                operation.status === 'completed' ? 'bg-gray-100 text-gray-800' :
                'bg-red-100 text-red-800'
              }`}>
                {operation.status.charAt(0).toUpperCase() + operation.status.slice(1)}
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Total Passengers</p>
                  <p className="text-2xl font-semibold">{operation.total_pax}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Checked In</p>
                  <p className="text-2xl font-semibold">{operation.checked_in_count}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Progress</p>
                  <p className="text-2xl font-semibold">{progress}%</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <MapPin className="h-8 w-8 text-purple-500" />
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Vehicle</p>
                  <p className="text-2xl font-semibold">{vehicle?.plate || 'N/A'}</p>
                  {vehicle && (
                    <p className={`text-sm ${vehicle.is_online ? 'text-green-600' : 'text-red-600'}`}>
                      {vehicle.is_online ? 'Online' : 'Offline'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-medium">Check-in Progress</h3>
              <span className="text-sm text-gray-600">
                {operation.checked_in_count} / {operation.total_pax} passengers
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Map */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <h3 className="text-lg font-medium">Live Tracking</h3>
                {vehicleLocation && (
                  <p className="text-sm text-gray-600">
                    Last update: {new Date(vehicleLocation.timestamp).toLocaleTimeString()}
                  </p>
                )}
              </div>
              <div className="p-4">
                <div style={{ height: '400px' }}>
                  {mapVehicles.length === 0 && !vehicleLocation ? (
                    <div className="flex items-center justify-center h-full bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                      <div className="text-center">
                        <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">Araç Konumu Bekleniyor</h3>
                        <p className="text-gray-500">
                          {!vehicle ? 'Bu operasyona henüz araç atanmamış' : 
                           'Araç henüz konum verisi göndermiyor'}
                        </p>
                        {vehicle && (
                          <p className="text-sm text-gray-400 mt-2">
                            Araç: {vehicle.plate}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <GoogleMaps
                      center={mapCenter}
                      vehicles={mapVehicles}
                      passengers={mapPassengers}
                      zoom={13}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Passenger Manifest */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b">
                <h3 className="text-lg font-medium">Passenger Manifest</h3>
              </div>
              <div className="p-4 max-h-96 overflow-y-auto">
                <div className="space-y-3">
                  {passengers.map((passenger) => (
                    <div 
                      key={passenger._id}
                      className={`p-3 rounded-lg border-l-4 ${
                        passenger.status === 'checked_in' ? 'border-green-500 bg-green-50' :
                        passenger.status === 'waiting' ? 'border-yellow-500 bg-yellow-50' :
                        passenger.status === 'no_show' ? 'border-red-500 bg-red-50' :
                        'border-gray-500 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">{passenger.name}</h4>
                          <p className="text-sm text-gray-600">{passenger.phone}</p>
                          {passenger.seat_no && (
                            <p className="text-sm text-gray-600">Seat: {passenger.seat_no}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            passenger.status === 'checked_in' ? 'bg-green-100 text-green-800' :
                            passenger.status === 'waiting' ? 'bg-yellow-100 text-yellow-800' :
                            passenger.status === 'no_show' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {passenger.status === 'checked_in' && <CheckCircle className="h-3 w-3 mr-1" />}
                            {passenger.status === 'waiting' && <Clock className="h-3 w-3 mr-1" />}
                            {passenger.status === 'no_show' && <XCircle className="h-3 w-3 mr-1" />}
                            {passenger.status.replace('_', ' ').charAt(0).toUpperCase() + passenger.status.replace('_', ' ').slice(1)}
                          </div>
                          {passenger.checked_in_at && (
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(passenger.checked_in_at).toLocaleTimeString()}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}