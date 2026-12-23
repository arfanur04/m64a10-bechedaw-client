import { z } from "zod";

export const shippingSchema = z.object({
  name: z.string().trim().min(1, "Receiver name is required").max(100),
  phone: z.string().trim().min(1, "Phone is required").max(30),
  address: z.string().trim().min(1, "Address is required").max(500),
  city: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});
export type ShippingInput = z.infer<typeof shippingSchema>;

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
  profileImage: z.string().max(500).optional(),
  businessName: z.string().trim().max(150).optional(),
  businessDescription: z.string().trim().max(1000).optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const sellerApplicationSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(150),
  businessDescription: z.string().trim().max(1000).optional(),
});
export type SellerApplicationInput = z.infer<typeof sellerApplicationSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  description: z.string().trim().max(500).optional(),
  image: z.string().url("Enter a valid image URL").max(500).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});
export type CategoryInput = z.infer<typeof categorySchema>;
