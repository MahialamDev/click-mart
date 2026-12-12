'use client';

import Image from 'next/image';
import Link from 'next/link';
import { CheckCheck, MessageCircle, Send, Star, Trash2, X } from 'lucide-react';
import { Review } from '@/types/product';

interface ReviewItemProps {
  review: Review;
  currentUserId: string | null;
  isAdmin: boolean;
  canReply?: boolean;
  loginHref: string;
  replyOpen: boolean;
  replyDraft: string;
  replySubmitting: boolean;
  deletingReview: boolean;
  deletingReplyId: string | null;
  onReplyClick: (reviewId: string) => void;
  onReplyDraftChange: (value: string) => void;
  onReplySubmit: (reviewId: string) => void;
  onReplyCancel: () => void;
  onDeleteReview: (reviewId: string) => void;
  onDeleteReply: (replyId: string) => void;
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function UserAvatar({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl: string | null;
}) {
  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-base-200 text-sm font-bold text-base-content">
      {imageUrl ? (
        <Image src={imageUrl} alt="" fill sizes="40px" unoptimized className="object-cover" />
      ) : (
        name.trim().slice(0, 1).toUpperCase() || '?'
      )}
    </div>
  );
}

const ReviewItem = ({
  review,
  currentUserId,
  isAdmin,
  canReply = true,
  loginHref,
  replyOpen,
  replyDraft,
  replySubmitting,
  deletingReview,
  deletingReplyId,
  onReplyClick,
  onReplyDraftChange,
  onReplySubmit,
  onReplyCancel,
  onDeleteReview,
  onDeleteReply,
}: ReviewItemProps) => {
  const canDeleteReview = isAdmin || currentUserId === review.userId;

  return (
    <article className="space-y-4 border-b border-base-300 pb-5 last:border-0">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={review.user.name} imageUrl={review.user.imageUrl} />
          <div className="min-w-0">
            <h5 className="truncate font-bold text-base-content">{review.user.name}</h5>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-base-content/60">
              <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
              {review.isVerifiedPurchase && (
                <span className="badge badge-success badge-outline badge-sm gap-1">
                  <CheckCheck className="h-3 w-3" aria-hidden="true" />
                  Verified purchase
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div
            className="flex text-warning"
            role="img"
            aria-label={`${review.rating} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                aria-hidden="true"
                className={`h-4 w-4 ${
                  star <= review.rating
                    ? 'fill-warning text-warning'
                    : 'text-base-300'
                }`}
              />
            ))}
          </div>
          {canDeleteReview && (
            <button
              type="button"
              onClick={() => onDeleteReview(review.id)}
              disabled={deletingReview}
              aria-label="Delete review"
              className="btn btn-ghost btn-xs text-error"
            >
              {deletingReview ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-base-content/80">
        {review.comment}
      </p>

      {review.replies.length > 0 && (
        <div className="space-y-3 border-l-2 border-primary/30 pl-4 sm:ml-6">
          {review.replies.map((reply) => {
            const canDeleteReply = isAdmin || currentUserId === reply.userId;
            return (
              <div key={reply.id} className="rounded-xl bg-base-200/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      name={reply.user.name}
                      imageUrl={reply.user.imageUrl}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-base-content">
                          {reply.user.name}
                        </span>
                        {(reply.isAdminReply || reply.isStoreReply) && (
                          <span className="badge badge-primary badge-sm">
                            Official Store
                          </span>
                        )}
                        {!reply.isAdminReply &&
                          !reply.isStoreReply &&
                          reply.user.role === 'SELLER' && (
                            <span className="badge badge-secondary badge-sm">
                              Store Owner
                            </span>
                          )}
                      </div>
                      <time
                        dateTime={reply.createdAt}
                        className="text-xs text-base-content/60"
                      >
                        {formatDate(reply.createdAt)}
                      </time>
                    </div>
                  </div>
                  {canDeleteReply && (
                    <button
                      type="button"
                      onClick={() => onDeleteReply(reply.id)}
                      disabled={deletingReplyId === reply.id}
                      aria-label="Delete reply"
                      className="btn btn-ghost btn-xs text-error"
                    >
                      {deletingReplyId === reply.id ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-base-content/80">
                  {reply.comment}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {canReply && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onReplyClick(review.id)}
            className="btn btn-ghost btn-xs gap-1 text-base-content/70"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Reply
          </button>
        </div>
      )}

      {replyOpen && canReply && (
        <div className="space-y-3 rounded-xl border border-base-300 bg-base-200/40 p-4 sm:ml-6">
          {currentUserId ? (
            <>
              <label className="form-control">
                <span className="label-text mb-2 font-medium text-base-content">
                  Write a reply
                </span>
                <textarea
                  value={replyDraft}
                  onChange={(event) => onReplyDraftChange(event.target.value)}
                  className="textarea textarea-bordered min-h-24 w-full bg-base-100 text-base-content"
                  placeholder="Share a helpful response..."
                  maxLength={2000}
                  required
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onReplyCancel}
                  className="btn btn-ghost btn-sm"
                  disabled={replySubmitting}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onReplySubmit(review.id)}
                  className="btn btn-primary btn-sm"
                  disabled={replySubmitting || !replyDraft.trim()}
                >
                  {replySubmitting ? (
                    <span className="loading loading-spinner loading-sm" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  Post reply
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-base-content">
              <Link href={loginHref} className="link link-primary">
                Sign in
              </Link>{' '}
              to reply to this review.
            </p>
          )}
        </div>
      )}
    </article>
  );
};

export default ReviewItem;
