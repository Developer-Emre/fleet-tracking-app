import { operationsService } from './operationsService';
import { vehiclesService } from './vehiclesService';
import { passengersService } from './passengersService';
import { locationsService, customerLocationsService } from './locationsService';

export interface DashboardStats {
  operations: {
    total: number;
    today: number;
    active: number;
    completed: number;
    upcoming: number;
  };
  passengers: {
    total: number;
    checked_in: number;
    waiting: number;
    no_show: number;
  };
  vehicles: {
    total: number;
    active: number;
    maintenance: number;
    available: number;
  };
  locations?: {
    total: number;
    active: number;
    assignments_today: number;
    popular_locations: Array<{
      location_id: string;
      name: string;
      assignment_count: number;
    }>;
  };
}

export const getDashboardStats = async (): Promise<DashboardStats> => {
  try {
    // Fetch data in parallel
    const [operations, vehicles, passengers, locationStats, customerLocationStats] = await Promise.all([
      operationsService.getAll(),
      vehiclesService.getAll(),
      // Get passengers from all operations
      Promise.all([
        operationsService.getAll().then(ops => 
          Promise.all(ops.map(op => passengersService.getByOperation(op._id)))
        )
      ]).then(results => results[0].flat()),
      // Location statistics (graceful fallback if not available)
      locationsService.getStats().catch(() => ({ total: 0, active: 0, by_type: {} })),
      customerLocationsService.getStats().catch(() => ({
        total_assignments: 0,
        today_assignments: 0,
        by_status: {},
        by_type: {},
        popular_locations: []
      }))
    ]);

    // Calculate operations stats
    const operationsStats = {
      total: operations.length,
      today: operations.filter(op => 
        new Date(op.start_time).toDateString() === new Date().toDateString()
      ).length,
      active: operations.filter(op => op.status === 'active').length,
      completed: operations.filter(op => op.status === 'completed').length,
      upcoming: operations.filter(op => 
        op.status === 'planned' && new Date(op.start_time) > new Date()
      ).length
    };

    // Calculate passengers stats
    const passengersStats = {
      total: passengers.length,
      checked_in: passengers.filter(p => p.status === 'checked_in').length,
      waiting: passengers.filter(p => p.status === 'waiting').length,
      no_show: passengers.filter(p => p.status === 'no_show').length
    };

    // Calculate vehicles stats
    const vehiclesStats = {
      total: vehicles.length,
      active: vehicles.filter(v => v.status === 'active').length,
      maintenance: vehicles.filter(v => v.status === 'maintenance').length,
      available: vehicles.filter(v => v.status === 'available').length
    };

    // Location stats (optional - will be 0 if backend not ready)
    const locationsStats = {
      total: locationStats.total,
      active: locationStats.active,
      assignments_today: customerLocationStats.today_assignments,
      popular_locations: customerLocationStats.popular_locations
    };

    return {
      operations: operationsStats,
      passengers: passengersStats,
      vehicles: vehiclesStats,
      locations: locationsStats
    };
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    throw new Error('Failed to fetch dashboard statistics');
  }
};

export const getTodayOperations = async () => {
  try {
    const operations = await operationsService.getAll();
    return operations.filter(op => 
      new Date(op.start_time).toDateString() === new Date().toDateString()
    );
  } catch (error) {
    console.error('Error fetching today operations:', error);
    throw new Error('Failed to fetch today operations');
  }
};

export const getActiveVehicles = async () => {
  try {
    const vehicles = await vehiclesService.getAll();
    return vehicles.filter(v => v.status === 'active');
  } catch (error) {
    console.error('Error fetching active vehicles:', error);
    throw new Error('Failed to fetch active vehicles');
  }
};