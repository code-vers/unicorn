'use client';

import { SectionSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { PaymentService, type PaymentStatusResponse } from '@/lib/api/payment.service';
import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 20;

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const bookingRefParam = searchParams.get('booking');
  const orderTrackingId = searchParams.get('OrderTrackingId');

  const [statusData, setStatusData] = useState<PaymentStatusResponse | null>(null);
  const [isPolling, setIsPolling] = useState(Boolean(orderTrackingId));

  useEffect(() => {
    if (!orderTrackingId) return;

    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      attempts += 1;
      try {
        const result = await PaymentService.getPaymentStatus(orderTrackingId);
        if (cancelled) return;
        setStatusData(result);
        if (result.paymentStatus === 'PENDING' && attempts < MAX_POLL_ATTEMPTS) {
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        } else {
          setIsPolling(false);
        }
      } catch {
        if (cancelled) return;
        if (attempts < MAX_POLL_ATTEMPTS) {
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        } else {
          setIsPolling(false);
        }
      }
    };

    void poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [orderTrackingId]);

  const paymentStatus = statusData?.paymentStatus;
  const bookingRef = statusData?.bookingReference ?? bookingRefParam;

  const isConfirmed = paymentStatus === 'SUCCESS';
  const isFailed = paymentStatus === 'FAILED';
  const isReview = paymentStatus === 'REVIEW_REQUIRED';

  const bannerBg = isFailed
    ? 'bg-red-50 border-red-100'
    : isReview
      ? 'bg-amber-50 border-amber-100'
      : 'bg-[#EBF7ED] border-[rgba(63,163,77,0.1)]';

  const iconBg = isFailed
    ? 'bg-red-600 shadow-red-600/30'
    : isReview
      ? 'bg-amber-500 shadow-amber-500/30'
      : 'bg-[#3FA34D] shadow-[#3FA34D]/30';

  const heading = isConfirmed
    ? 'Payment confirmed!'
    : isFailed
      ? 'Payment was not completed'
      : isReview
        ? 'Payment received for review'
        : orderTrackingId
          ? 'Confirming your payment…'
          : 'Reservation received!';

  const subtitle = isConfirmed
    ? 'Your payment has been verified and your booking is now confirmed.'
    : isFailed
      ? 'The payment did not go through. You can start a new checkout from your dashboard.'
      : isReview
        ? 'Your payment was received after the reservation hold expired. Our team is reviewing it and will confirm or refund shortly.'
        : 'Thank you for choosing Unicorn Rent a Car. Payment confirmation can take a few moments while Pesapal completes verification.';

  const badgeStyle = isConfirmed
    ? 'bg-[#EBF7ED] text-[#2F853B]'
    : isFailed
      ? 'bg-red-100 text-red-700'
      : 'bg-[#FEF3C7] text-[#D97706]';

  const badgeLabel = isConfirmed
    ? 'Confirmed'
    : isFailed
      ? 'Payment Failed'
      : isReview
        ? 'Under Review'
        : 'Pending Confirmation';

  return (
    <div className='w-full max-w-[700px] bg-white rounded-[20px] shadow-sm border border-[#E5E7EB] overflow-hidden'>
      <div className={`px-10 py-12 flex flex-col items-center text-center border-b ${bannerBg}`}>
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-lg ${iconBg}`}>
          {isFailed ? (
            <XCircle size={40} className='text-white' />
          ) : isReview ? (
            <AlertTriangle size={40} className='text-white' />
          ) : !isConfirmed && isPolling ? (
            <Clock size={40} className='text-white' />
          ) : (
            <CheckCircle2 size={40} className='text-white' />
          )}
        </div>
        <h1 className='text-[32px] font-bold text-[#0A1413] font-montserrat mb-3'>{heading}</h1>
        <p className='text-[16px] text-[#4B5563] font-lato max-w-[480px] leading-relaxed'>
          {subtitle}
        </p>
        {isPolling && !isConfirmed && !isFailed && !isReview && (
          <div className='mt-4 flex items-center gap-2 text-sm text-[#4B5563]'>
            <Spinner size='sm' />
            <span>Checking payment status with Pesapal…</span>
          </div>
        )}
      </div>

      <div className='p-10 space-y-8'>
        <div className='flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-[#ffffff] rounded-[12px] border border-[#F3F4F6]'>
          <div>
            <p className='text-[13px] text-[#6B7280] font-bold uppercase tracking-wide mb-1'>
              Booking Reference
            </p>
            <p className='text-[24px] font-bold text-[#1A1A1A] font-montserrat'>
              {bookingRef ? `#${bookingRef}` : 'Available in My Bookings'}
            </p>
          </div>
          <div className={`mt-4 md:mt-0 px-4 py-2 rounded-[50px] text-[13px] font-bold tracking-wide uppercase ${badgeStyle}`}>
            {badgeLabel}
          </div>
        </div>

        <div className='space-y-6'>
          <h3 className='text-[18px] font-bold text-[#1A1A1A] font-montserrat border-b border-gray-100 pb-3'>
            What happens next?
          </h3>
          <ul className='space-y-4'>
            <li className='flex gap-4'>
              <div className='w-8 h-8 rounded-full bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center font-bold shrink-0'>
                1
              </div>
              <p className='text-[15px] text-[#4B5563] font-lato pt-1 leading-relaxed'>
                Our team will review your request and vehicle availability for your selected dates.
              </p>
            </li>
            <li className='flex gap-4'>
              <div className='w-8 h-8 rounded-full bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center font-bold shrink-0'>
                2
              </div>
              <p className='text-[15px] text-[#4B5563] font-lato pt-1 leading-relaxed'>
                You will receive an email and dashboard notification once Pesapal confirms your
                payment.
              </p>
            </li>
            <li className='flex gap-4'>
              <div className='w-8 h-8 rounded-full bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center font-bold shrink-0'>
                3
              </div>
              <p className='text-[15px] text-[#4B5563] font-lato pt-1 leading-relaxed'>
                Once confirmed, you can track your booking status directly from your dashboard.
              </p>
            </li>
          </ul>
        </div>

        <div className='flex flex-col sm:flex-row gap-4 pt-4 border-t border-gray-100'>
          <Link
            href='/dashboard/my-bookings'
            className='flex-1 bg-[#3FA34D] text-white h-[56px] rounded-[50px] flex items-center justify-center font-bold text-[16px] hover:bg-[#358a3a] transition-colors shadow-md'
          >
            View My Dashboard
          </Link>
          <Link
            href='/'
            className='flex-1 bg-white text-[#4B5563] border border-[#D1D5DB] h-[56px] rounded-[50px] flex items-center justify-center font-bold text-[16px] hover:bg-gray-50 transition-colors'
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className='min-h-screen bg-[#ffffff] flex flex-col items-center justify-center p-6 py-20'>
      <Suspense fallback={<SectionSkeleton className='w-full max-w-[700px]' rows={5} />}>
        <CheckoutSuccessContent />
      </Suspense>
    </div>
  );
}
