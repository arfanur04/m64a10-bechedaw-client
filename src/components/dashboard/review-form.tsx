"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { Star } from "lucide-react";
import { createReview } from "@/features/reviews/api";
import { AppButton } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { apiErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/cn";

export function ReviewForm({ orderId }: { orderId: string }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");

  const mutation = useMutation({
    mutationFn: () => createReview({ orderId, rating, comment: comment.trim() || undefined }),
    onSuccess: () => {
      toast.success("Review submitted — thank you!");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
    },
    onError: (e) => toast.danger("Could not submit review", { description: apiErrorMessage(e) ?? "This order may already have a review." }),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}
      className="rounded-2xl bg-white p-6 ring-1 ring-line"
    >
      <h3 className="font-heading text-lg font-semibold">Leave a review, after delivery</h3>
      <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} star${value > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(value)}
            onMouseLeave={() => setHover(0)}
            onFocus={() => setHover(value)}
            onBlur={() => setHover(0)}
            onClick={() => setRating(value)}
            className="p-0.5"
          >
            <Star className={cn("h-7 w-7", (hover || rating) >= value ? "fill-marigold text-marigold-dark" : "text-ink/30")} aria-hidden />
          </button>
        ))}
        <span className="ml-2 text-sm text-ink-soft">{rating}/5</span>
      </div>
      <label className="mt-4 block text-sm font-semibold" htmlFor="review-comment">Comment</label>
      <textarea
        id="review-comment"
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How was the item?"
        maxLength={1000}
        className={`${inputClass} mt-1.5`}
      />
      <AppButton type="submit" className="mt-4" isPending={mutation.isPending} isDisabled={mutation.isPending}>
        Submit review
      </AppButton>
    </form>
  );
}
