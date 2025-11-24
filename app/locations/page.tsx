'use client';

import { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { Location } from '@/types';
import { locationsService } from '@/lib/services/locationsService'; // TODO: Enable when backend ready
import { Plus, Search, Edit, Trash2, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const loadLocations = useCallback(async () => {
    try {
      setLoading(true);
      
      // TODO: Enable when backend locations endpoint is ready
      // const result = await locationsService.getLocationsFiltered({
      //   location_type: typeFilter === 'all' ? undefined : typeFilter,
      //   search: searchTerm || undefined,
      //   status: 'active',
      //   limit: 50
      // });
      // setLocations(result.data);
      
      // Mock data for now
      console.warn('Using mock locations data - backend endpoint not available');
      const mockLocations = [
        {
          _id: '1',
          location_id: 'LOC001',
          name: 'Istanbul Airport',
          location_type: 'airport' as const,
          address: {
            city: 'Istanbul',
            country: 'Turkey'
          },
          coordinates: {
            lat: 41.2619,
            lng: 28.7425
          },
          status: 'active' as const,
          created_by: 'system',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '2',
          location_id: 'LOC002',
          name: 'Grand Bazaar',
          location_type: 'tourist_spot' as const,
          address: {
            city: 'Istanbul',
            country: 'Turkey'
          },
          coordinates: {
            lat: 41.0106,
            lng: 28.9681
          },
          status: 'active' as const,
          created_by: 'system',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ];
      
      setLocations(mockLocations);
      
    } catch (error) {
      console.error('Error loading locations:', error);
      toast('Locations endpoint not available - using mock data', {
        icon: '⚠️',
        duration: 3000
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadLocations();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, loadLocations]);

  const getLocationTypeBadge = (type: string) => {
    const typeConfig = {
      hotel: { text: 'Hotel', className: 'bg-blue-100 text-blue-800' },
      airport: { text: 'Airport', className: 'bg-green-100 text-green-800' },
      tourist_spot: { text: 'Tourist Spot', className: 'bg-purple-100 text-purple-800' },
      residential: { text: 'Residential', className: 'bg-gray-100 text-gray-800' },
      commercial: { text: 'Commercial', className: 'bg-orange-100 text-orange-800' },
      other: { text: 'Other', className: 'bg-yellow-100 text-yellow-800' }
    };
    
    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.other;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        {config.text}
      </span>
    );
  };

  if (loading) {
    return (
      <ProtectedRoute requiredPermission="canViewOperations">
        <Layout>
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-xl">Loading locations...</div>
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
                <h1 className="text-3xl font-bold text-gray-900">Locations Management</h1>
                <p className="mt-2 text-gray-600">Manage pickup and dropoff locations</p>
              </div>
              <button
                onClick={() => {
                  // TODO: Open create location modal
                  toast('🔧 Create location functionality coming soon', {
                    icon: 'ℹ️'
                  });
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Location
              </button>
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
                    placeholder="Search by name, ID or city..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="w-48">
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select 
                  value={typeFilter} 
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Types</option>
                  <option value="hotel">Hotel</option>
                  <option value="airport">Airport</option>
                  <option value="tourist_spot">Tourist Spot</option>
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Locations Grid */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium">Location List</h2>
              <p className="text-gray-600">Showing {locations.length} locations</p>
            </div>
            
            {locations.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-gray-500">No locations found.</p>
                <p className="text-sm text-gray-400 mt-2">
                  {searchTerm || typeFilter !== 'all' 
                    ? 'Try adjusting your search or filters.' 
                    : 'Create your first location to get started.'
                  }
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
                {locations.map((location: Location) => (
                  <div key={location._id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">{location.name}</h3>
                        <p className="text-sm text-gray-500">ID: {location.location_id}</p>
                      </div>
                      {getLocationTypeBadge(location.location_type)}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div className="text-sm text-gray-600">
                          <div>{location.address.city}, {location.address.country}</div>
                          {location.address.street && (
                            <div className="text-xs text-gray-500">{location.address.street}</div>
                          )}
                        </div>
                      </div>

                      {location.coordinates && (
                        <div className="text-xs text-gray-500">
                          Coordinates: {location.coordinates.lat.toFixed(4)}, {location.coordinates.lng.toFixed(4)}
                        </div>
                      )}

                      {location.capacity && (
                        <div className="text-sm text-gray-600">
                          Capacity: {location.capacity} people
                        </div>
                      )}

                      {location.description && (
                        <div className="text-sm text-gray-600">
                          {location.description.substring(0, 100)}
                          {location.description.length > 100 && '...'}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        location.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {location.status.charAt(0).toUpperCase() + location.status.slice(1)}
                      </span>
                      
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            // TODO: Open edit location modal
                            toast(`✏️ Edit location ${location.name}`, {
                              icon: 'ℹ️'
                            });
                          }}
                          className="text-blue-600 hover:text-blue-900 p-1"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            // TODO: Open delete confirmation modal
                            toast(`🗑️ Delete location ${location.name}`, {
                              icon: 'ℹ️'
                            });
                          }}
                          className="text-red-600 hover:text-red-900 p-1"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}