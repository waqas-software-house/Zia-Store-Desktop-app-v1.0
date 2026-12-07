// shared/validators.ts - Zod runtime validators for IPC & Forms
import { z } from 'zod';

export const MoneyIntSchema = z.number().int();

export const ProductSchema = z.object({
  id: z.number().optional(),
  sku: z.string().min(1, 'SKU is required'),
  barcode: z.string().default(''),
  name: z.string().min(1, 'Product name is required'),
  nameAlt: z.string().optional(),
  categoryId: z.number().int().positive('Category is required'),
  brandId: z.number().int().optional(),
  unitId: z.number().int().optional(),
  costMinor: MoneyIntSchema.nonnegative('Cost must be positive or zero'),
  salePriceMinor: MoneyIntSchema.nonnegative('Sale price must be positive or zero'),
  wholesalePriceMinor: MoneyIntSchema.optional(),
  minPriceMinor: MoneyIntSchema.optional(),
  taxRatePercent: z.number().min(0).max(100).default(0),
  trackStock: z.boolean().default(true),
  currentStock: z.number().default(0),
  reorderLevel: z.number().default(5),
  isActive: z.boolean().default(true),
  image: z.string().optional(),
  imagePath: z.string().optional(),
  thumbPath: z.string().optional(),
  extraBarcodes: z.array(z.string()).optional(),
});

export const CustomerSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, 'Customer name is required'),
  fatherName: z.string().optional(),
  cnicNo: z.string().optional(),
  cnicFrontImage: z.string().optional(),
  cnicBackImage: z.string().optional(),
  photoPath: z.string().optional(),
  dob: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  guarantorName: z.string().optional(),
  guarantorPhone: z.string().optional(),
  creditLimitMinor: MoneyIntSchema.default(0),
  dueDays: z.number().int().default(30),
  openingBalanceMinor: MoneyIntSchema.default(0),
  taxStatus: z.enum(['Filer', 'Non-Filer']).default('Non-Filer'),
  priceTier: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const SupplierSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, 'Supplier name is required'),
  companyName: z.string().optional(),
  logoImage: z.string().optional(),
  contactPersons: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  ntnStrn: z.string().optional(),
  bankName: z.string().optional(),
  bankAccountTitle: z.string().optional(),
  bankIban: z.string().optional(),
  address: z.string().optional(),
  documents: z.string().optional(),
  openingBalanceMinor: MoneyIntSchema.default(0),
  currentBalanceMinor: MoneyIntSchema.default(0),
  isActive: z.boolean().default(true),
});

export const InvoiceItemSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  productId: z.number().int().positive(),
  barcode: z.string().optional(),
  description: z.string().min(1),
  qty: z.number().positive('Quantity must be greater than zero'),
  rateMinor: MoneyIntSchema.nonnegative(),
  costMinor: MoneyIntSchema.default(0),
  lineDiscountMinor: MoneyIntSchema.default(0),
  lineTaxMinor: MoneyIntSchema.default(0),
  lineTotalMinor: MoneyIntSchema,
});

export const PaymentDetailsSchema = z.object({
  method: z.enum(['cash', 'card', 'bank', 'split', 'credit']),
  amountMinor: MoneyIntSchema.nonnegative(),
  cashTenderedMinor: MoneyIntSchema.optional(),
  changeDueMinor: MoneyIntSchema.optional(),
  reference: z.string().optional(),
  splitDetails: z.object({
    cashMinor: MoneyIntSchema.optional(),
    cardMinor: MoneyIntSchema.optional(),
    bankMinor: MoneyIntSchema.optional(),
    creditMinor: MoneyIntSchema.optional(),
  }).optional(),
});

export const CreateInvoicePayloadSchema = z.object({
  requestId: z.string().regex(/^[a-zA-Z0-9:_-]{8,128}$/).optional(),
  invoice: z.object({
    invoiceNo: z.number().int().optional(),
    series: z.string().default('INV'),
    date: z.string().optional(),
    customerId: z.number().int().default(1),
    customerName: z.string().optional(),
    status: z.enum(['draft', 'completed', 'held', 'void', 'returned']).default('completed'),
    items: z.array(InvoiceItemSchema).min(1, 'At least one item is required'),
    totalQty: z.number().positive(),
    subTotalMinor: MoneyIntSchema,
    discountMinor: MoneyIntSchema.default(0),
    taxRatePercent: z.number().default(0),
    taxMinor: MoneyIntSchema.default(0),
    grandTotalMinor: MoneyIntSchema,
    paidMinor: MoneyIntSchema.default(0),
    balanceMinor: MoneyIntSchema.default(0),
    paymentType: z.enum(['cash', 'card', 'bank', 'split', 'credit']).default('cash'),
    paymentMethod: z.string().optional(),
    cashReceivedMinor: MoneyIntSchema.optional(),
    changeReturnedMinor: MoneyIntSchema.optional(),
    userId: z.number().optional(),
    registerSessionId: z.number().optional(),
    notes: z.string().optional(),
  }),
  payment: PaymentDetailsSchema.optional(),
});

export const StockAdjustPayloadSchema = z.object({
  productId: z.number().int().positive(),
  qtyChange: z.number(), // positive or negative
  reason: z.string().min(1),
  userId: z.number().optional(),
  costMinor: MoneyIntSchema.optional(),
  allowNegativeStock: z.boolean().default(false),
});

export const SalesReturnPayloadSchema = z.object({
  invoiceId: z.number().int().positive(),
  customerId: z.number().int().positive(),
  reason: z.string().min(1),
  userId: z.number().optional(),
  shiftId: z.number().optional(),
  refundMethod: z.string().optional(),
  items: z.array(z.object({
    productId: z.number().int().positive(),
    qty: z.number().positive(),
    rateMinor: MoneyIntSchema.nonnegative(),
    refundMinor: MoneyIntSchema.nonnegative(),
    restockItem: z.boolean().default(true),
  })).min(1),
});

export const BrandingSchema = z.object({
  logoPath: z.string().optional(),
  splashImage: z.string().optional(),
  splashTagline: z.string().optional(),
  splashBg: z.string().optional(),
  splashDuration: z.number().min(500).max(10000).default(2000),
  splashAnimation: z.string().default('fade'),
  favicon: z.string().optional(),
});

export const StaffProfileSchema = z.object({
  id: z.number().optional(),
  photoPath: z.string().optional(),
  fullName: z.string().min(1, 'Full name is required'),
  fatherName: z.string().optional(),
  cnicNo: z.string().optional(),
  cnicFrontImage: z.string().optional(),
  cnicBackImage: z.string().optional(),
  dob: z.string().optional(),
  gender: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  joinDate: z.string().optional(),
  designation: z.string().optional(),
  salaryMinor: MoneyIntSchema.default(0),
  commissionPercent: z.number().min(0).max(100).default(0),
  documentsJson: z.string().optional(),
  isActive: z.boolean().default(true),
});
