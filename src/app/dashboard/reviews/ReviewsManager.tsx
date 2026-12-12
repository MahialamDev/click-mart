"use client";

import ReviewItem from "@/components/products/details/ReviewItem";
import axiosInstance from "@/Hooks/axiosInstance";
import type { Review } from "@/types/product";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-hot-toast";

interface ReviewEntry {
  review: Review;
  productTitle: string;
  storeName: string | null;
}

interface Props {
  entries: ReviewEntry[];
  currentUserId: string;
  isAdmin: boolean;
}

export default function ReviewsManager({
  entries,
  currentUserId,
  isAdmin,
}: Props) {
  const router = useRouter();
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);

  const submitReply = async (reviewId: string) => {
    if (!replyDraft.trim() || replySubmitting) return;
    setReplySubmitting(true);
    try {
      const response = await axiosInstance.post(`/reviews/${reviewId}/replies`, {
        comment: replyDraft.trim(),
      });
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Reply could not be posted.");
      }
      setReplyDraft("");
      setReplyOpenId(null);
      toast.success("Official reply posted.");
      router.refresh();
    } catch (error) {
      console.error("Failed to post dashboard review reply:", error);
      toast.error("Reply could not be posted.");
    } finally {
      setReplySubmitting(false);
    }
  };

  const deleteReview = async (reviewId: string) => {
    if (!window.confirm("Delete this review and its replies?")) return;
    setDeletingReviewId(reviewId);
    try {
      const response = await axiosInstance.delete(`/reviews/${reviewId}`);
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Review could not be deleted.");
      }
      toast.success("Review deleted.");
      router.refresh();
    } catch (error) {
      console.error("Failed to delete dashboard review:", error);
      toast.error("Review could not be deleted.");
    } finally {
      setDeletingReviewId(null);
    }
  };

  const deleteReply = async (replyId: string) => {
    if (!window.confirm("Delete this reply?")) return;
    setDeletingReplyId(replyId);
    try {
      const response = await axiosInstance.delete(`/reviews/replies/${replyId}`);
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Reply could not be deleted.");
      }
      toast.success("Reply deleted.");
      router.refresh();
    } catch (error) {
      console.error("Failed to delete dashboard review reply:", error);
      toast.error("Reply could not be deleted.");
    } finally {
      setDeletingReplyId(null);
    }
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-12 text-center text-base-content/60">
        No product reviews yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {entries.map(({ review, productTitle, storeName }) => (
        <article
          key={review.id}
          className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 pb-3">
            <h2 className="font-semibold">{productTitle}</h2>
            {storeName && (
              <span className="badge badge-secondary badge-outline">{storeName}</span>
            )}
          </div>
          <ReviewItem
            review={review}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            canReply
            loginHref="/login"
            replyOpen={replyOpenId === review.id}
            replyDraft={replyDraft}
            replySubmitting={replySubmitting}
            deletingReview={deletingReviewId === review.id}
            deletingReplyId={deletingReplyId}
            onReplyClick={(id) => {
              setReplyOpenId((current) => (current === id ? null : id));
              setReplyDraft("");
            }}
            onReplyDraftChange={setReplyDraft}
            onReplySubmit={(id) => void submitReply(id)}
            onReplyCancel={() => {
              setReplyOpenId(null);
              setReplyDraft("");
            }}
            onDeleteReview={(id) => void deleteReview(id)}
            onDeleteReply={(id) => void deleteReply(id)}
          />
        </article>
      ))}
    </div>
  );
}
