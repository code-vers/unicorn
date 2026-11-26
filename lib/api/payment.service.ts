import { apiClient, extractErrorMessage } from '../api-client';

export interface PaymentRecord {
  id: string;
  amount: string;
  paymentMethod: 'MPESA' | 'AIRTEL' | 'CARD' | 'PESAPAL';
  provider: 'MANUAL' | 'PESAPAL';
  transactionId?: string | null;
  providerTrackingId?: string | null;
  providerConfirmationCode?: string | null;
  providerPaymentMethod?: string | null;
  providerStatus?: string | null;
  paymentStatus: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED' | 'REVIEW_REQUIRED' | 'REFUND_PENDING';
  paymentType: string;
  createdAt: string;
  booking: {
    id: string;
    referenceId: string;
    totalAmount: string;
    amountPaid: string;
    vehicle: { name: string };
  };
}

export interface PaymentStatusResponse {
  paymentStatus: PaymentRecord['paymentStatus'];
  bookingStatus: string;
  bookingReference: string;
  paymentType: string;
  amount: string;
  paymentMethod: PaymentRecord['paymentMethod'];
}

interface CheckoutSession {
  url: string;
  reference: string;
}

const createSession = async (path: string, bookingId: string): Promise<CheckoutSession> => {
  try {
    const response = await apiClient.post(path, { bookingId });
    return response.data.data;
  } catch (error) {
    throw new Error(extractErrorMessage(error, 'Unable to start secure checkout'));
  }
};

export const PaymentService = {
  createExtensionSession: (bookingId: string) =>
    createSession('/payments/create-extension-session', bookingId),

  getPaymentStatus: async (orderTrackingId: string): Promise<PaymentStatusResponse> => {
    try {
      const response = await apiClient.get('/payments/status', {
        params: { orderTrackingId }
      });
      return response.data.data;
    } catch (error) {
      throw new Error(extractErrorMessage(error, 'Unable to verify payment status'));
    }
  },

  reviewPayment: async (paymentId: string, action: 'CONFIRM' | 'REFUND'): Promise<PaymentRecord> => {
    try {
      const response = await apiClient.post('/payments/' + paymentId + '/review', { action });
      return response.data.data;
    } catch (error) {
      throw new Error(extractErrorMessage(error, 'Unable to review payment'));
    }
  },

  refreshPayment: async (paymentId: string): Promise<PaymentRecord> => {
    try {
      const response = await apiClient.post('/payments/' + paymentId + '/refresh');
      return response.data.data;
    } catch (error) {
      throw new Error(extractErrorMessage(error, 'Unable to refresh payment status'));
    }
  },

  getMyPayments: async (): Promise<PaymentRecord[]> => {
    try {
      const response = await apiClient.get('/payments/my-payments');
      return response.data.data;
    } catch (error) {
      throw new Error(extractErrorMessage(error, 'Unable to load payment history'));
    }
  }
};
