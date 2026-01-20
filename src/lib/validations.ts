import { z } from "zod";

// Common validation patterns
const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const pincodeRegex = /^\d{6}$/;

// Address Form Schema
export const addressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be less than 100 characters")
    .regex(/^[a-zA-Z\s]+$/, "Full name can only contain letters and spaces"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid Indian phone number"),
  pincode: z
    .string()
    .trim()
    .regex(pincodeRegex, "Pincode must be exactly 6 digits"),
  address: z
    .string()
    .trim()
    .min(10, "Address must be at least 10 characters")
    .max(500, "Address must be less than 500 characters"),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(100, "City must be less than 100 characters"),
  state: z
    .string()
    .trim()
    .min(2, "State must be at least 2 characters")
    .max(100, "State must be less than 100 characters"),
});

export type AddressFormData = z.infer<typeof addressSchema>;

// Product Form Schema
export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Product name must be at least 3 characters")
    .max(200, "Product name must be less than 200 characters"),
  categoryId: z
    .string()
    .min(1, "Please select a category"),
  price: z
    .number({ invalid_type_error: "Price must be a number" })
    .positive("Price must be greater than 0")
    .max(10000000, "Price is too high"),
  mrp: z
    .number({ invalid_type_error: "MRP must be a number" })
    .positive("MRP must be greater than 0")
    .max(10000000, "MRP is too high"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be less than 2000 characters")
    .optional()
    .or(z.literal("")),
  stock: z
    .number({ invalid_type_error: "Stock must be a number" })
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .max(1000000, "Stock is too high"),
  isActive: z.boolean().default(true),
}).refine((data) => data.price <= data.mrp, {
  message: "Price cannot be greater than MRP",
  path: ["price"],
});

export type ProductFormData = z.infer<typeof productSchema>;

// Category Form Schema
export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name must be less than 100 characters"),
  isActive: z.boolean().default(true),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

// Service Form Schema
export const serviceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Service name must be at least 2 characters")
    .max(100, "Service name must be less than 100 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(500, "Description must be less than 500 characters"),
  isActive: z.boolean().default(true),
});

export type ServiceFormData = z.infer<typeof serviceSchema>;

// Service Request Form Schema
export const serviceRequestSchema = z.object({
  vehicleType: z.enum(["Truck", "Bus", "Other"], {
    required_error: "Please select a vehicle type",
  }),
  serviceId: z
    .string()
    .min(1, "Please select a service"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional()
    .or(z.literal("")),
  preferredDate: z
    .date({
      required_error: "Please select a preferred date",
      invalid_type_error: "Please select a valid date",
    })
    .refine((date) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return date >= today;
    }, "Preferred date must be today or later"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid Indian phone number"),
});

export type ServiceRequestFormData = z.infer<typeof serviceRequestSchema>;

// Contact Form Schema (no login required)
export const contactFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid Indian phone number"),
  vehicleType: z.enum(["Truck", "Trailer", "Other"], {
    required_error: "Please select a vehicle type",
  }),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(500, "Message must be less than 500 characters"),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;

// Search Query Schema - for sanitizing search inputs
export const searchSchema = z.object({
  query: z
    .string()
    .trim()
    .max(100, "Search query is too long")
    .transform((val) => val.replace(/[<>'"]/g, "")), // Remove potentially dangerous characters
});

export type SearchFormData = z.infer<typeof searchSchema>;

// Helper function to sanitize search input
export const sanitizeSearchQuery = (query: string): string => {
  return query
    .trim()
    .slice(0, 100) // Limit length
    .replace(/[<>'"&]/g, ""); // Remove dangerous characters
};
