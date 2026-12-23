import { z } from "zod";

export const listingSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  description: z.string().trim().min(1, "Description is required").max(5000),
  price: z.coerce.number().positive("Price must be positive").max(100_000_000),
  categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Choose a category"),
  condition: z.enum(["new", "like-new", "used", "refurbished"]),
  location: z.string().trim().min(1, "Location is required").max(100),
});

export type ListingInput = z.infer<typeof listingSchema>;

export const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like new" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
] as const;
