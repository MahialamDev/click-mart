'use client';

import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MessageSquare, Star } from 'lucide-react';
import { toast } from 'react-hot-toast';
import axiosInstance from '@/Hooks/axiosInstance';
import { RootState } from '@/redux/store';
import { useSelector } from 'react-redux';
import { Review } from '@/types/product';
import ReviewItem from './ReviewItem';

interface ProductReviewData {
  reviews: Review[];
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

interface ProductReviewsProps {
  productId: string;
}

const emptyData: ProductReviewData = {
  reviews: [],
  averageRating: 0,
  totalReviews: 0,
  ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data.message || fallback;
  }
  return fallback;
}

const ProductReviews = ({ productId }: ProductReviewsProps) => {
  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.user);
  const authLoading = useSelector((state: RootState) => state.auth.loading);
  const [reviewData, setReviewData] = useState(emptyData);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [isReplySubmitting, setIsReplySubmitting] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    const response = await axiosInstance.get<ApiResponse<ProductReviewData>>(
      `/products/${productId}/reviews`,
    );
    if (!response.data.data) {
      throw new Error('Review data was missing from the response.');
    }
    return response.data.data;
  }, [productId]);

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');

    try {
      setReviewData(await fetchReviews());
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Reviews could not be loaded.'));
    } finally {
      setIsLoading(false);
    }
  }, [fetchReviews]);

  useEffect(() => {
    let active = true;

    fetchReviews()
      .then((data) => {
        if (active) setReviewData(data);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(getErrorMessage(error, 'Reviews could not be loaded.'));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchReviews]);

  const handleSubmitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!comment.trim()) {
      toast.error('Please write a comment before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      await axiosInstance.post(`/products/${productId}/reviews`, {
        rating,
        comment: comment.trim(),
      });
      setComment('');
      setRating(5);
      toast.success('Your review has been submitted.');
      await loadReviews();
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Your review could not be submitted.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReply = async (reviewId: string) => {
    if (!replyDraft.trim()) {
      toast.error('Please write a reply before submitting.');
      return;
    }

    setIsReplySubmitting(true);
    try {
      await axiosInstance.post(`/reviews/${reviewId}/replies`, {
        comment: replyDraft.trim(),
      });
      setReplyDraft('');
      setReplyingTo(null);
      toast.success('Your reply has been posted.');
      await loadReviews();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Your reply could not be posted.'));
    } finally {
      setIsReplySubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm('Delete this review and all of its replies?')) {
      return;
    }

    setDeletingReviewId(reviewId);
    try {
      await axiosInstance.delete(`/reviews/${reviewId}`);
      toast.success('Review deleted.');
      await loadReviews();
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, 'The review could not be deleted.'));
    } finally {
      setDeletingReviewId(null);
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!window.confirm('Delete this reply?')) {
      return;
    }

    setDeletingReplyId(replyId);
    try {
      await axiosInstance.delete(`/reviews/replies/${replyId}`);
      toast.success('Reply deleted.');
      await loadReviews();
    } catch (error) {
      toast.error(getErrorMessage(error, 'The reply could not be deleted.'));
    } finally {
      setDeletingReplyId(null);
    }
  };

  const currentUserReview = user
    ? reviewData.reviews.find((review) => review.userId === user.id)
    : undefined;
  const loginHref = '/login';

  return (
    <section id="reviews" className="space-y-8" aria-labelledby="review-summary-title">
      <div className="grid gap-6 rounded-2xl border border-base-300 bg-base-200/40 p-5 sm:grid-cols-[minmax(12rem,0.8fr)_1.2fr] sm:p-6">
        <div className="flex flex-col items-center justify-center rounded-xl bg-base-100 p-5 text-center">
          <h3 id="review-summary-title" className="text-sm font-bold text-base-content">
            Customer ratings
          </h3>
          <p className="mt-2 text-4xl font-black text-base-content">
            {reviewData.averageRating.toFixed(1)}
            <span className="text-lg font-semibold text-base-content/60"> / 5</span>
          </p>
          <div
            className="mt-2 flex text-warning"
            role="img"
            aria-label={`${reviewData.averageRating.toFixed(1)} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                aria-hidden="true"
                className={`h-5 w-5 ${
                  star <= Math.round(reviewData.averageRating)
                    ? 'fill-warning text-warning'
                    : 'text-base-300'
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-sm text-base-content/70">
            {reviewData.totalReviews}{' '}
            {reviewData.totalReviews === 1 ? 'review' : 'reviews'}
          </p>
        </div>

        <div className="space-y-2 self-center">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = reviewData.ratingBreakdown[
              stars as 1 | 2 | 3 | 4 | 5
            ];
            return (
              <div key={stars} className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-3">
                <span className="flex items-center gap-1 text-xs text-base-content/70">
                  {stars} <Star className="h-3 w-3 fill-warning text-warning" />
                </span>
                <progress
                  className="progress progress-warning h-2 w-full"
                  value={count}
                  max={Math.max(reviewData.totalReviews, 1)}
                  aria-label={`${stars} star reviews`}
                />
                <span className="text-right text-xs text-base-content/60">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3" role="status" aria-label="Loading reviews">
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-24 w-full" />
        </div>
      ) : loadError ? (
        <div className="alert alert-error" role="alert">
          <span>{loadError}</span>
          <button type="button" className="btn btn-sm" onClick={() => void loadReviews()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          {authLoading ? (
            <div className="skeleton h-32 w-full" role="status" aria-label="Checking your account" />
          ) : !user ? (
            <div className="rounded-2xl border border-base-300 bg-base-200/40 p-5">
              <p className="text-sm text-base-content">
                Sign in to share your experience with this product.
              </p>
              <Link href={loginHref} className="btn btn-primary btn-sm mt-3">
                Sign in to write a review
              </Link>
            </div>
          ) : currentUserReview ? (
            <div className="alert border border-primary/30 bg-primary/10 text-base-content" role="status">
              <MessageSquare className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>You have already reviewed this product.</span>
              <span className="badge badge-primary">Review submitted</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitReview}
              className="space-y-4 rounded-2xl border border-base-300 bg-base-200/40 p-5"
            >
              <div>
                <h4 className="flex items-center gap-2 font-bold text-base-content">
                  <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
                  Write a review
                </h4>
                <p className="mt-1 text-xs text-base-content/60">
                  Your rating helps other customers make informed choices.
                </p>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-base-content">
                  Your rating
                </legend>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      aria-pressed={rating === star}
                      className="rounded p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <Star
                        aria-hidden="true"
                        className={`h-6 w-6 ${
                          star <= rating
                            ? 'fill-warning text-warning'
                            : 'text-base-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="form-control">
                <span className="label-text mb-2 font-medium text-base-content">
                  Your review
                </span>
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="What did you think about this product?"
                  className="textarea textarea-bordered min-h-28 w-full bg-base-100 text-base-content"
                  maxLength={2000}
                  required
                />
                <span className="mt-1 text-right text-xs text-base-content/60">
                  {comment.length}/2000
                </span>
              </label>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting || !comment.trim()}
              >
                {isSubmitting && <span className="loading loading-spinner loading-sm" />}
                Submit review
              </button>
            </form>
          )}

          <div className="space-y-5">
            {reviewData.reviews.length > 0 ? (
              reviewData.reviews.map((review) => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  currentUserId={user?.id ?? null}
                  isAdmin={user?.role === 'ADMIN'}
                  canReply={user?.role === 'ADMIN' || user?.role === 'SELLER'}
                  loginHref={loginHref}
                  replyOpen={replyingTo === review.id}
                  replyDraft={replyDraft}
                  replySubmitting={isReplySubmitting}
                  deletingReview={deletingReviewId === review.id}
                  deletingReplyId={deletingReplyId}
                  onReplyClick={(reviewId) => {
                    setReplyingTo(reviewId);
                    setReplyDraft('');
                  }}
                  onReplyDraftChange={setReplyDraft}
                  onReplySubmit={handleSubmitReply}
                  onReplyCancel={() => {
                    setReplyingTo(null);
                    setReplyDraft('');
                  }}
                  onDeleteReview={handleDeleteReview}
                  onDeleteReply={handleDeleteReply}
                />
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-base-300 p-6 text-center text-sm text-base-content/60">
                No reviews yet. Be the first to review this product.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default ProductReviews;
