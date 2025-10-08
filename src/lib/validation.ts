import { z } from 'zod'

// User validation schemas
export const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().optional(),
  role: z.enum(['CLIENT', 'SUPPLIER', 'ADMIN', 'DELIVERY_AGENT']).default('CLIENT'),
  address: z.string().optional(),
  city: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional()
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
})

export const updateUserSchema = createUserSchema.partial().omit({ password: true })

// Product validation schemas
export const createProductSchema = z.object({
  brandId: z.string().min(1, 'Brand ID is required'),
  name: z.string().min(1, 'Product name is required'),
  size: z.number().positive('Size must be positive'),
  type: z.enum(['FULL_BOTTLE', 'EMPTY_BOTTLE']),
  priceFull: z.number().int().positive('Full price must be positive'),
  priceEmpty: z.number().int().positive('Empty price must be positive'),
  description: z.string().optional(),
  image: z.string().optional()
})

export const updateProductSchema = createProductSchema.partial()

// Order validation schemas
export const createOrderSchema = z.object({
  clientId: z.string().min(1, 'Client ID is required'),
  items: z.array(z.object({
    productId: z.string().min(1, 'Product ID is required'),
    quantity: z.number().int().positive('Quantity must be positive'),
    unitPrice: z.number().int().positive('Unit price must be positive'),
    totalPrice: z.number().int().positive('Total price must be positive'),
    isExchange: z.boolean().default(false)
  })).min(1, 'At least one item is required'),
  deliveryAddress: z.string().min(5, 'Delivery address is required'),
  notes: z.string().optional(),
  totalAmount: z.number().int().positive('Total amount must be positive'),
  deliveryFee: z.number().int().min(0, 'Delivery fee cannot be negative').default(0)
})

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'])
})

// Brand validation schemas
export const createBrandSchema = z.object({
  name: z.string().min(1, 'Brand name is required'),
  logo: z.string().optional(),
  description: z.string().optional()
})

export const updateBrandSchema = createBrandSchema.partial()

// Supplier validation schemas
export const createSupplierSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  companyName: z.string().min(1, 'Company name is required'),
  brandId: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional()
})

export const updateSupplierSchema = createSupplierSchema.partial().omit({ userId: true })

// Supplier product validation schemas
export const updateSupplierProductSchema = z.object({
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  price: z.number().int().positive('Price must be positive').optional(),
  isActive: z.boolean().optional()
})

// Generic validation helper
export function validateRequest<T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; error: string } {
  try {
    const validatedData = schema.parse(data)
    return { success: true, data: validatedData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.issues.map(err => `${err.path.join('.')}: ${err.message}`).join(', ')
      return { success: false, error: errorMessage }
    }
    return { success: false, error: 'Validation failed' }
  }
}
