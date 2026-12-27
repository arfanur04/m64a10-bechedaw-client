"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal, toast } from "@heroui/react";
import { Star } from "lucide-react";
import { updateReview } from "@/features/reviews/api";
import type { Review } from "@/features/shared/types";
import { AppButton } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { apiErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/cn";

/** Buyer edits their own review: star picker + comment, pre-filled. */
export function EditReviewModal({ review, onClose }: { review: Review; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(review.rating);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(review.comment ?? "");

  const mutation = useMutation({
    mutationFn: () => updateReview(review._id, { rating, comment: comment.trim() || undefined }),
    onSuccess: () => {
      toast.success("Review updated");
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      onClose();
    },
    onError: (e) => toast.danger("Could not update review", { description: apiErrorMessage(e) }),
  });

  return (
    <Modal isOpen onOpenChange={(open) => !open && onClose()}>
      <Modal.Trigger className="hidden" aria-hidden tabIndex={-1} />
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog>
            <form
              onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}
            >
              <Modal.Header>
                <Modal.Heading>Edit review</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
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
                <label className="mt-4 block text-sm font-semibold" htmlFor="edit-review-comment">Comment</label>
                <textarea
                  id="edit-review-comment"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How was the item?"
                  maxLength={1000}
                  className={`${inputClass} mt-1.5`}
                />
              </Modal.Body>
              <Modal.Footer>
                <AppButton variant="secondary" onPress={onClose} isDisabled={mutation.isPending}>Cancel</AppButton>
                <AppButton type="submit" isPending={mutation.isPending} isDisabled={mutation.isPending}>Save changes</AppButton>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
