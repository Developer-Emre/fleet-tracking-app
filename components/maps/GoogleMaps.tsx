'use client';

import { useEffect, useRef, useState, useMemo } from 'react';

// Google Maps component with real-time vehicle tracking
interface GoogleMapsProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  vehicles?: Array<{
    id: string;
    plate: string;
    position: { lat: number; lng: number };
    previousPosition?: { lat: number; lng: number }; // For smooth animation
    heading?: number;
    speed?: number;
    isOnline: boolean;
    routePath?: Array<{ 
      lat: number; 
      lng: number; 
      timestamp: string;
      speed?: number; // For color coding routes
    }>;
  }>;
  passengers?: Array<{
    id: string;
    name: string;
    pickup_point: { lat: number; lng: number; address: string };
    status: 'waiting' | 'checked_in' | 'no_show';
  }>;
  onVehicleClick?: (vehicleId: string) => void;
  onPassengerClick?: (passengerId: string) => void;
}

export default function GoogleMaps({
  center = { lat: 40.9055, lng: 29.2880 }, // Midpoint between airport and nearby hospital
  zoom = 13,
  vehicles = [],
  passengers = [],
  onVehicleClick,
  onPassengerClick
}: GoogleMapsProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [vehicleMarkers, setVehicleMarkers] = useState<Map<string, google.maps.Marker>>(new Map());
  const [passengerMarkers, setPassengerMarkers] = useState<Map<string, google.maps.Marker>>(new Map());
  const [routePolylines, setRoutePolylines] = useState<Map<string, google.maps.Polyline[]>>(new Map());
  const [isLoaded, setIsLoaded] = useState(false);

  // Memoize center to prevent unnecessary re-renders
  const memoizedCenter = useMemo(() => center, [center.lat, center.lng]);

  // Initialize Google Maps
  useEffect(() => {
    const initMap = () => {
      if (!mapRef.current || !window.google) {
        console.error('Map container or Google Maps API not available');
        return;
      }

      try {
        const googleMap = new google.maps.Map(mapRef.current, {
          center: memoizedCenter,
          zoom,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }]
            }
          ]
        });

        setMap(googleMap);
        setIsLoaded(true);
        console.log('Google Maps initialized successfully');
      } catch (error) {
        console.error('Error initializing Google Maps:', error);
        setIsLoaded(false);
      }
    };

    // Check if Google Maps API key is available
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey === 'your-google-maps-api-key-here') {
      console.error('Google Maps API key not configured');
      return;
    }

    // Load Google Maps script if not already loaded
    if (!window.google && !document.getElementById('google-maps-script')) {
      const script = document.createElement('script');
      script.id = 'google-maps-script';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      script.onerror = (error) => {
        console.error('Error loading Google Maps script:', error);
        setIsLoaded(false);
      };
      document.head.appendChild(script);
    } else if (window.google) {
      initMap();
    } else {
      // Script is loading, wait for it
      const checkGoogleMaps = setInterval(() => {
        if (window.google) {
          clearInterval(checkGoogleMaps);
          initMap();
        }
      }, 100);
      
      // Cleanup after 10 seconds
      setTimeout(() => {
        clearInterval(checkGoogleMaps);
        if (!window.google) {
          console.error('Google Maps failed to load after 10 seconds');
          setIsLoaded(false);
        }
      }, 10000);
    }
  }, [memoizedCenter, zoom]);

  // Utility function to validate coordinates
  const isValidCoordinate = (coord: unknown): coord is { lat: number; lng: number } => {
    return coord && 
           typeof coord === 'object' &&
           coord !== null &&
           'lat' in coord &&
           'lng' in coord &&
           typeof (coord as { lat: unknown }).lat === 'number' && 
           typeof (coord as { lng: unknown }).lng === 'number' && 
           !isNaN((coord as { lat: number }).lat) && 
           !isNaN((coord as { lng: number }).lng) &&
           (coord as { lat: number }).lat >= -90 && (coord as { lat: number }).lat <= 90 &&
           (coord as { lng: number }).lng >= -180 && (coord as { lng: number }).lng <= 180;
  };

  // Speed-based color coding for routes
  const getSpeedColor = (speed?: number): string => {
    if (!speed || speed === 0) return '#6B7280'; // Gray for stopped
    if (speed < 10) return '#EF4444'; // Red for very slow
    if (speed < 30) return '#F59E0B'; // Orange for slow
    if (speed < 50) return '#10B981'; // Green for normal
    return '#3B82F6'; // Blue for fast
  };

  // Get route opacity based on timestamp (newer = more opaque)
  const getRouteOpacity = (timestamp: string): number => {
    const now = new Date();
    const routeTime = new Date(timestamp);
    const ageInMinutes = (now.getTime() - routeTime.getTime()) / (1000 * 60);
    
    // Fade out over 30 minutes
    if (ageInMinutes > 30) return 0.2;
    if (ageInMinutes > 15) return 0.4;
    if (ageInMinutes > 5) return 0.6;
    return 0.8;
  };

  // Smooth vehicle animation between positions
  const animateVehicleMovement = (
    marker: google.maps.Marker, 
    fromPos: { lat: number; lng: number }, 
    toPos: { lat: number; lng: number },
    duration: number = 2000
  ): Promise<void> => {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const latDiff = toPos.lat - fromPos.lat;
      const lngDiff = toPos.lng - fromPos.lng;

      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Smooth easing function
        const easeProgress = progress < 0.5 
          ? 2 * progress * progress 
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        const currentLat = fromPos.lat + (latDiff * easeProgress);
        const currentLng = fromPos.lng + (lngDiff * easeProgress);

        marker.setPosition({ lat: currentLat, lng: currentLng });

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          resolve();
        }
      };

      requestAnimationFrame(animate);
    });
  };

  // Update vehicle markers
  useEffect(() => {
    if (!map || !isLoaded || !window.google?.maps) return;

    // Double check that map is a valid Google Maps instance
    if (!(map instanceof google.maps.Map)) {
      console.error('Map is not a valid Google Maps instance');
      return;
    }

    // Clean up function
    const updateVehicleMarkers = async () => {
      // Get existing markers for potential animation
      const existingMarkers = new Map(vehicleMarkers);
      const newVehicleMarkers = new Map();

      // Process each vehicle
      for (const vehicle of vehicles) {
        // Validate coordinates before creating marker
        if (!isValidCoordinate(vehicle.position)) {
          console.warn(`Invalid coordinates for vehicle ${vehicle.id}:`, vehicle.position);
          continue;
        }

        try {
          const existingMarker = existingMarkers.get(vehicle.id);
          let marker: google.maps.Marker;

          if (existingMarker && vehicle.previousPosition) {
            // Animate existing marker to new position
            marker = existingMarker;
            
            // Update marker appearance based on current state
            marker.setIcon({
              path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: vehicle.speed && vehicle.speed > 0 ? 6 : 5,
              fillColor: vehicle.isOnline ? 
                (vehicle.speed && vehicle.speed > 30 ? '#10B981' : '#3B82F6') : '#EF4444',
              fillOpacity: vehicle.isOnline ? 1 : 0.6,
              strokeWeight: 2,
              strokeColor: '#FFFFFF',
              rotation: vehicle.heading || 0
            });

            // Animate movement if position changed
            if (vehicle.previousPosition.lat !== vehicle.position.lat || 
                vehicle.previousPosition.lng !== vehicle.position.lng) {
              
              // Non-blocking animation
              animateVehicleMovement(
                marker, 
                vehicle.previousPosition, 
                vehicle.position,
                1500 // 1.5 second smooth animation
              ).catch(console.warn);
            }
          } else {
            // Create new marker
            marker = new google.maps.Marker({
              position: vehicle.position,
              map,
              title: `${vehicle.plate} - ${vehicle.isOnline ? 'Online' : 'Offline'} ${vehicle.speed ? `(${vehicle.speed} km/h)` : ''}`,
              icon: {
                path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                scale: vehicle.speed && vehicle.speed > 0 ? 6 : 5,
                fillColor: vehicle.isOnline ? 
                  (vehicle.speed && vehicle.speed > 30 ? '#10B981' : '#3B82F6') : '#EF4444',
                fillOpacity: vehicle.isOnline ? 1 : 0.6,
                strokeWeight: 2,
                strokeColor: '#FFFFFF',
                rotation: vehicle.heading || 0
              },
              // Add pulsing animation for active vehicles
              animation: vehicle.speed && vehicle.speed > 0 ? 
                google.maps.Animation.BOUNCE : undefined
            });
          }

          // Enhanced info window with speed and status
          const infoWindow = new google.maps.InfoWindow({
            content: `
              <div class="p-3">
                <h3 class="font-semibold text-lg">${vehicle.plate}</h3>
                <div class="mt-2 space-y-1">
                  <p class="text-sm">
                    Status: <span class="${vehicle.isOnline ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}">${vehicle.isOnline ? '🟢 Online' : '🔴 Offline'}</span>
                  </p>
                  ${vehicle.speed ? `<p class="text-sm">🚗 Speed: <span class="font-medium">${vehicle.speed} km/h</span></p>` : ''}
                  ${vehicle.heading ? `<p class="text-sm">🧭 Heading: ${vehicle.heading}°</p>` : ''}
                  <p class="text-xs text-gray-500">Last update: ${new Date().toLocaleTimeString()}</p>
                </div>
              </div>
            `
          });

          marker.addListener('click', () => {
            infoWindow.open(map, marker);
            onVehicleClick?.(vehicle.id);
          });

          newVehicleMarkers.set(vehicle.id, marker);
        } catch (error) {
          console.error('Error creating vehicle marker:', error);
        }
      }

      // Clean up old markers that are not being reused
      existingMarkers.forEach((marker, vehicleId) => {
        if (!newVehicleMarkers.has(vehicleId)) {
          try {
            marker.setMap(null);
          } catch (error) {
            console.warn('Error removing old marker:', error);
          }
        }
      });

      setVehicleMarkers(newVehicleMarkers);
    };

    updateVehicleMarkers();
    
    // Cleanup function
    return () => {
      vehicleMarkers.forEach(marker => {
        try {
          marker.setMap(null);
        } catch {
          // Ignore cleanup errors  
        }
      });
    };
  }, [map, vehicles, isLoaded, onVehicleClick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update route polylines for vehicle tracking
  useEffect(() => {
    if (!map || !isLoaded || !window.google?.maps) return;
    
    const updateRoutePolylines = () => {
      // Clear existing polylines
      routePolylines.forEach(polylines => {
        polylines.forEach(polyline => {
          try {
            polyline.setMap(null);
          } catch {
            // Ignore cleanup errors
          }
        });
      });
      
      const newRoutePolylines = new Map();

      vehicles.forEach(vehicle => {
        try {
          // Only draw route if vehicle has route history
          if (!vehicle.routePath || vehicle.routePath.length < 2) return;

          const vehiclePolylines: google.maps.Polyline[] = [];

          // Create speed-based segments for multi-color routes
          for (let i = 0; i < vehicle.routePath.length - 1; i++) {
            const currentPoint = vehicle.routePath[i];
            const nextPoint = vehicle.routePath[i + 1];
            
            // Create individual segment with speed-based color
            const segmentColor = getSpeedColor(currentPoint.speed);
            const segmentOpacity = getRouteOpacity(currentPoint.timestamp);
            
            const segmentPolyline = new google.maps.Polyline({
              path: [
                { lat: currentPoint.lat, lng: currentPoint.lng },
                { lat: nextPoint.lat, lng: nextPoint.lng }
              ],
              geodesic: true,
              strokeColor: segmentColor,
              strokeOpacity: segmentOpacity,
              strokeWeight: currentPoint.speed && currentPoint.speed > 20 ? 4 : 3,
              map: map,
              zIndex: 1000 + (currentPoint.speed || 0) // Higher speed = higher z-index
            });

            vehiclePolylines.push(segmentPolyline);
          }

          // Add directional arrows every few segments
          if (vehicle.routePath.length > 3) {
            const arrowPolyline = new google.maps.Polyline({
              path: vehicle.routePath.map(point => ({
                lat: point.lat,
                lng: point.lng
              })),
              geodesic: true,
              strokeOpacity: 0, // Invisible line for arrows
              map: map,
              icons: [{
                icon: {
                  path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                  scale: 3,
                  strokeColor: vehicle.isOnline ? '#1E40AF' : '#4B5563',
                  fillColor: vehicle.isOnline ? '#3B82F6' : '#6B7280',
                  fillOpacity: 0.8
                },
                offset: '0%',
                repeat: '80px'
              }],
              zIndex: 2000
            });

            vehiclePolylines.push(arrowPolyline);
          }

          newRoutePolylines.set(vehicle.id, vehiclePolylines);
        } catch (error) {
          console.error('Error creating route polyline:', error);
        }
      });

      setRoutePolylines(newRoutePolylines);
    };

    updateRoutePolylines();
    
    // Cleanup function
    return () => {
      routePolylines.forEach(polylines => {
        polylines.forEach(polyline => {
          try {
            polyline.setMap(null);
          } catch {
            // Ignore cleanup errors
          }
        });
      });
    };
  }, [map, vehicles, isLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update passenger markers
  useEffect(() => {
    if (!map || !isLoaded || !window.google?.maps) return;
    
    if (!(map instanceof google.maps.Map)) {
      console.error('Map is not a valid Google Maps instance for passengers');
      return;
    }

    const updatePassengerMarkers = () => {
      // Remove old markers safely
      passengerMarkers.forEach(marker => {
        try {
          if (marker && typeof marker.setMap === 'function') {
            marker.setMap(null);
          }
        } catch (error) {
          console.warn('Error removing passenger marker:', error);
        }
      });
      const newPassengerMarkers = new Map();

      // Add new passenger markers
      passengers.forEach(passenger => {
        // Validate coordinates before creating marker
        if (!isValidCoordinate(passenger.pickup_point)) {
          console.warn(`Invalid coordinates for passenger ${passenger.id}:`, passenger.pickup_point);
          return;
        }

        const getMarkerColor = () => {
          switch (passenger.status) {
            case 'checked_in': return '#10B981'; // Green
            case 'waiting': return '#F59E0B';    // Yellow
            case 'no_show': return '#EF4444';   // Red
            default: return '#6B7280';          // Gray
          }
        };

        try {
          const marker = new google.maps.Marker({
            position: passenger.pickup_point,
            map,
            title: `${passenger.name} - ${passenger.status}`,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: getMarkerColor(),
              fillOpacity: 0.8,
              strokeWeight: 2,
              strokeColor: '#FFFFFF'
            }
          });

        // Info window
        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div class="p-2">
              <h3 class="font-semibold">${passenger.name}</h3>
              <p class="text-sm text-gray-600">Status: ${passenger.status}</p>
              <p class="text-sm">${passenger.pickup_point.address}</p>
            </div>
          `
        });

        marker.addListener('click', () => {
          infoWindow.open(map, marker);
          onPassengerClick?.(passenger.id);
        });

          newPassengerMarkers.set(passenger.id, marker);
        } catch (error) {
          console.error('Error creating passenger marker:', error);
        }
      });

      setPassengerMarkers(newPassengerMarkers);
    };

    updatePassengerMarkers();
    
    // Cleanup function
    return () => {
      passengerMarkers.forEach(marker => {
        try {
          marker.setMap(null);
        } catch {
          // Ignore cleanup errors
        }
      });
    };
  }, [map, passengers, isLoaded, onPassengerClick]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="w-full h-full">
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />
      {!isLoaded && (
        <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
          <div className="text-center">
            {process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY === 'your-google-maps-api-key-here' ? (
              <>
                <div className="text-red-500 text-4xl mb-4">🗺️</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Google Maps API Key Required</h3>
                <p className="text-gray-600 mb-2">Please configure your Google Maps API key in .env.local</p>
                <p className="text-sm text-gray-500">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-api-key</p>
              </>
            ) : (
              <>
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-gray-600">Loading map...</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}