// lib/validation.ts - Input Validation & Sanitization
import { z } from 'zod';

// Auth validation schemas
export const LoginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .max(255, 'Email too long')
    .transform(val => val.toLowerCase().trim()),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain lowercase, uppercase and number')
});

export const RegisterSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .max(255, 'Email too long')
    .transform(val => val.toLowerCase().trim()),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain lowercase, uppercase and number'),
  first_name: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name too long')
    .regex(/^[a-zA-ZçğıöşüÇĞIİÖŞÜ\s]+$/, 'First name contains invalid characters')
    .transform(val => val.trim()),
  last_name: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name too long')
    .regex(/^[a-zA-ZçğıöşüÇĞIİÖŞÜ\s]+$/, 'Last name contains invalid characters')
    .transform(val => val.trim()),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
  role: z.enum(['admin', 'driver', 'guide'], {
    message: 'Invalid role selected'
  })
});

// Operation validation schemas
export const CreateOperationSchema = z.object({
  tour_name: z
    .string()
    .min(1, 'Tour name is required')
    .max(200, 'Tour name too long')
    .regex(/^[a-zA-Z0-9\s\-çğıöşüÇĞIİÖŞÜ]+$/, 'Tour name contains invalid characters')
    .transform(val => val.trim()),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .refine(val => {
      const date = new Date(val);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return date >= today;
    }, 'Date cannot be in the past'),
  start_time: z
    .string()
    .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Time must be in HH:MM format'),
  vehicle_id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid vehicle ID format'),
  driver_id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid driver ID format'),
  guide_id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid guide ID format'),
  total_pax: z
    .number()
    .min(1, 'At least 1 passenger required')
    .max(55, 'Maximum 55 passengers allowed')
});

// Vehicle validation schemas
export const CreateVehicleSchema = z.object({
  plate: z
    .string()
    .min(1, 'License plate is required')
    .max(15, 'License plate too long')
    .regex(/^[A-Z0-9\s]+$/, 'Invalid license plate format')
    .transform(val => val.toUpperCase().trim()),
  brand: z
    .string()
    .min(1, 'Brand is required')
    .max(50, 'Brand name too long')
    .regex(/^[a-zA-Z\s]+$/, 'Brand contains invalid characters')
    .transform(val => val.trim()),
  model: z
    .string()
    .min(1, 'Model is required')
    .max(50, 'Model name too long')
    .regex(/^[a-zA-Z0-9\s\-]+$/, 'Model contains invalid characters')
    .transform(val => val.trim()),
  capacity: z
    .number()
    .min(1, 'Capacity must be at least 1')
    .max(55, 'Maximum capacity is 55')
});

// Passenger validation schemas
export const CreatePassengerSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .regex(/^[a-zA-ZçğıöşüÇĞIİÖŞÜ\s]+$/, 'Name contains invalid characters')
    .transform(val => val.trim()),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
  pickup_point: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    address: z
      .string()
      .min(1, 'Address is required')
      .max(200, 'Address too long')
      .transform(val => val.trim())
  }),
  seat_no: z
    .string()
    .optional()
    .transform(val => val?.trim()),
  notes: z
    .string()
    .max(500, 'Notes too long')
    .optional()
    .transform(val => val?.trim())
});

// GPS/Location validation
export const LocationSchema = z.object({
  lat: z
    .number()
    .min(-90, 'Invalid latitude')
    .max(90, 'Invalid latitude'),
  lng: z
    .number()
    .min(-180, 'Invalid longitude')
    .max(180, 'Invalid longitude'),
  heading: z
    .number()
    .min(0)
    .max(360)
    .optional(),
  speed: z
    .number()
    .min(0)
    .max(200) // 200 km/h max speed
    .optional()
});

// Search/Filter validation
export const SearchSchema = z.object({
  query: z
    .string()
    .max(100, 'Search query too long')
    .regex(/^[a-zA-Z0-9\s\-çğıöşüÇĞIİÖŞÜ]*$/, 'Search contains invalid characters')
    .transform(val => val.trim()),
  page: z
    .number()
    .min(1)
    .max(1000)
    .default(1),
  limit: z
    .number()
    .min(1)
    .max(100)
    .default(10)
});

// Validation helper functions
export class ValidationHelper {
  static validateAndSanitize<T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; errors: string[] } {
    try {
      const result = schema.parse(data);
      return { success: true, data: result };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.issues.map((err: z.ZodIssue) => `${err.path.join('.')}: ${err.message}`);
        return { success: false, errors };
      }
      return { success: false, errors: ['Validation failed'] };
    }
  }

  static sanitizeHtml(input: string): string {
    // Basic HTML sanitization
    return input
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  static sanitizeFileName(filename: string): string {
    return filename
      .replace(/[^a-zA-Z0-9\-_.]/g, '_')
      .replace(/_{2,}/g, '_')
      .substring(0, 255);
  }

  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  static isValidObjectId(id: string): boolean {
    const objectIdRegex = /^[a-f\d]{24}$/i;
    return objectIdRegex.test(id);
  }

  static normalizePhoneNumber(phone: string): string {
    // Remove all non-digit characters except +
    const cleaned = phone.replace(/[^\d+]/g, '');
    
    // Add + if not present and starts with country code
    if (!cleaned.startsWith('+') && cleaned.length > 10) {
      return '+' + cleaned;
    }
    
    return cleaned;
  }
}

// Export all schemas and types
export type LoginFormData = z.infer<typeof LoginSchema>;
export type RegisterFormData = z.infer<typeof RegisterSchema>;
export type CreateOperationData = z.infer<typeof CreateOperationSchema>;
export type CreateVehicleData = z.infer<typeof CreateVehicleSchema>;
export type CreatePassengerData = z.infer<typeof CreatePassengerSchema>;
export type LocationData = z.infer<typeof LocationSchema>;
export type SearchData = z.infer<typeof SearchSchema>;