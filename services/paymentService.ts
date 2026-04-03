
import { Booking, User, PaymentMode, PaymentGateway } from '../types';
import { bookingService } from './bookingService';
import { auditLogService } from './auditLogService';
import { agentService } from './agentService';
import { dbHelper } from './firestoreHelper';
import { functions } from './firebase'; 
import { httpsCallable } from 'firebase/functions';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number; 
  currency: string;
  name: string;
  description: string;
  image?: string;
  order_id?: string; 
  handler: (response: any) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: { [key: string]: string }; 
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
}

class PaymentService {
  private razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || "";

  async initiatePayment(
    booking: Booking, 
    type: 'ADVANCE' | 'FULL' | 'BALANCE',
    brandColor: string,
    onSuccess: (paymentId: string) => void,
    onFailure: (error: string) => void,
    overrideAmount?: number 
  ) {
    try {
      let amountToPay = 0;
      const currency = booking.currency || 'INR';

      if (overrideAmount && overrideAmount > 0) {
          amountToPay = overrideAmount;
      } else {
          if (type === 'FULL') {
            amountToPay = booking.balanceAmount; 
          } else if (type === 'ADVANCE') {
            if (booking.paidAmount > 0) throw new Error("Advance already paid. Please pay balance.");
            amountToPay = booking.advanceAmount;
          } else if (type === 'BALANCE') {
            amountToPay = booking.balanceAmount;
          }
      }

      if (amountToPay <= 0) throw new Error("No pending balance to pay.");

      // Create Order via Backend
      console.log(`Initiating Payment Order for: ₹${amountToPay}`);
      const order = await this.createPaymentOrder(booking.id, amountToPay, currency, {
          paymentType: 'BOOKING',
          bookingId: booking.id,
          refNo: booking.uniqueRefNo
      });
      console.log("Order created:", order);

      this.openRazorpay(
          order,
          booking.agentName || "Idea Holiday Partner",
          `Payment for Trip #${booking.uniqueRefNo} (${type})`,
          brandColor,
          {
             name: booking.agentName, 
             email: "client@example.com", 
             contact: "9999999999"
          },
          // META DATA FOR WEBHOOK
          {
              paymentType: 'BOOKING',
              bookingId: booking.id,
              refNo: booking.uniqueRefNo
          },
          async (response) => {
              console.log("Razorpay success response (Booking):", response);
              const paymentId = response.razorpay_payment_id;

              if (!paymentId) {
                  console.error("No payment ID received from Razorpay");
                  onFailure("Payment ID missing from gateway response.");
                  return;
              }

              // VERIFY PAYMENT VIA BACKEND
              try {
                  console.log("Calling verifyRazorpayPayment for booking...");
                  const verifyFn = httpsCallable(functions, 'verifyRazorpayPayment');
                  const verificationResult = await verifyFn({
                      razorpay_order_id: response.razorpay_order_id,
                      razorpay_payment_id: response.razorpay_payment_id,
                      razorpay_signature: response.razorpay_signature
                  });
                  
                  const resultData = verificationResult.data as any;
                  console.log("Verification result:", resultData);

                  if (!resultData || !resultData.success) {
                      console.error("Verification result failed:", resultData);
                      
                      // Wait 3 seconds and check if webhook already updated the booking
                      console.log("Verification failed. Waiting for webhook check...");
                      await new Promise(r => setTimeout(r, 3000));
                      const updatedBooking = await bookingService.getBooking(booking.id);
                      if (updatedBooking && updatedBooking.paidAmount > booking.paidAmount) {
                          console.log("Payment confirmed via Webhook/DB check.");
                          onSuccess(paymentId);
                          return;
                      }

                      throw new Error(resultData?.message || "Payment verification returned failure status.");
                  }

                  // OPTIMISTIC PAYMENT RECORDING
                  try {
                      await bookingService.recordPayment(
                          booking.id,
                          amountToPay,
                          'ONLINE',
                          `Gateway: ${paymentId}`,
                          { id: 'frontend_verified', name: 'System', role: 'ADMIN' } as any,
                          'VERIFIED',
                          'MANUAL'
                      );
                  } catch (recordError) {
                      console.warn("Optimistic record failed (might be duplicate):", recordError);
                      // We don't throw here because the verification was successful
                  }
                  
                  onSuccess(paymentId);
                  
              } catch (error: any) {
                  console.error("Verification failed:", error);
                  // If verification fails, we should still inform the user that the payment might be processed via webhook
                  alert("Payment verification pending. If your amount was deducted, your booking will be updated automatically within 5 minutes. Please do not pay again.");
                  onFailure(error.message || "Payment verification failed.");
              }
          },
          onFailure
      );

    } catch (err: any) {
        console.error("Payment Init Failed", err);
        onFailure(err.message || "Could not initiate payment.");
    }
  }

  async initiateWalletTopUp(
    user: User,
    amount: number,
    onSuccess: (newBalance: number) => void,
    onFailure: (error: string) => void
  ) {
      try {
          if (amount <= 0) throw new Error("Invalid amount.");

          const order = await this.createPaymentOrder(`wallet_${user.id}`, amount, 'INR', {
              paymentType: 'WALLET',
              userId: user.id
          });

          this.openRazorpay(
              order,
              user.companyName || user.name,
              "Wallet Top-up",
              "#0ea5e9", 
              {
                  name: user.name,
                  email: user.email,
                  contact: user.phone
              },
              {
                  paymentType: 'WALLET',
                  userId: user.id
              },
              async (response) => {
                  console.log("Razorpay success response (Wallet):", response);
                  const paymentId = response.razorpay_payment_id;
                  
                  if (!paymentId) {
                      console.error("No payment ID received from Razorpay");
                      onFailure("Payment ID missing from gateway response.");
                      return;
                  }

                  try {
                      // Verify
                      console.log("Calling verifyRazorpayPayment for wallet...");
                      const verifyFn = httpsCallable(functions, 'verifyRazorpayPayment');
                      const verificationResult = await verifyFn({
                          razorpay_order_id: response.razorpay_order_id,
                          razorpay_payment_id: response.razorpay_payment_id,
                          razorpay_signature: response.razorpay_signature
                      });

                      const resultData = verificationResult.data as any;
                      console.log("Verification result:", resultData);

                      if (!resultData || !resultData.success) {
                          console.error("Verification result failed:", resultData);
                          
                          // Wait 3 seconds and check if webhook already updated the wallet
                          console.log("Verification failed. Waiting for webhook check...");
                          await new Promise(r => setTimeout(r, 3000));
                          const updatedUser = await dbHelper.getById<User>('users', user.id);
                          if (updatedUser && (updatedUser.walletBalance || 0) > (user.walletBalance || 0)) {
                              console.log("Wallet top-up confirmed via Webhook/DB check.");
                              onSuccess(updatedUser.walletBalance || 0);
                              return;
                          }

                          throw new Error(resultData?.message || "Payment verification returned failure status.");
                      }

                      // 1. Log Attempt
                      await auditLogService.logAction({
                          entityType: 'PAYMENT',
                          entityId: paymentId,
                          action: 'WALLET_TOPUP_PROCESSING',
                          description: `Processing Gateway Payment: ₹${amount}`,
                          user: user,
                          newValue: { amount: amount, gatewayId: paymentId }
                      });

                      // 2. Optimistic Balance Update
                      try {
                          const newBalance = await agentService.addWalletFunds(user.id, amount);

                          // 3. Log Success
                          await auditLogService.logAction({
                              entityType: 'PAYMENT',
                              entityId: paymentId,
                              action: 'WALLET_TOPUP',
                              description: `Wallet Top-up Successful`,
                              user: user,
                              newValue: { 
                                  amount: amount, 
                                  newBalance: newBalance,
                                  verified: true
                              }
                          });

                          // 4. Update UI
                          onSuccess(newBalance);
                      } catch (balanceError) {
                          console.warn("Optimistic balance update failed (might be duplicate):", balanceError);
                          // We still call onSuccess if we know the webhook will handle it, 
                          // but let's be safe and reload the user if possible.
                          onSuccess(user.walletBalance || 0);
                      }

                  } catch (error: any) {
                      console.error("Verification failed:", error);
                      alert("Payment verification pending. If your account was debited, your balance will be updated automatically via our secure server within a few minutes. Please check your balance shortly.");
                      onFailure(error.message || "Verification failed. Please check your balance shortly.");
                  }
              },
              onFailure
          );

      } catch (err: any) {
          onFailure(err.message);
      }
  }

  async processWalletDeduction(agent: User, booking: Booking, amount: number) {
      const available = (agent.walletBalance || 0) + (agent.creditLimit || 0);
      if (available < amount) {
          throw new Error("Insufficient wallet balance or credit limit.");
      }

      const newBalance = await agentService.addWalletFunds(agent.id, -amount);

      await bookingService.recordPayment(
          booking.id,
          amount,
          'WALLET',
          `Wallet Deduct: ${booking.uniqueRefNo}`,
          agent,
          'VERIFIED' // Wallet deductions are always verified internal actions
      );

      await auditLogService.logAction({
          entityType: 'PAYMENT',
          entityId: `wallet_pay_${Date.now()}`,
          action: 'WALLET_PAYMENT',
          description: `Booking Payment via Wallet for ${booking.uniqueRefNo}`,
          user: agent,
          newValue: { amount: -amount, newBalance: newBalance, bookingId: booking.id }
      });
  }

  // --- INTERNAL ---

  private openRazorpay(
      order: any, 
      name: string, 
      description: string, 
      color: string, 
      prefill: any, 
      notes: { [key: string]: string },
      onSuccess: (res: any) => void, 
      onFailure: (err: string) => void
  ) {
      // Flag to track if success handler has been called.
      // Razorpay modal auto-closes on success, triggering ondismiss.
      // We must prevent ondismiss from calling onFailure in this case.
      let isPaymentSuccessful = false;

      const options: RazorpayOptions = {
        key: this.razorpayKey,
        amount: order.amount,
        currency: order.currency,
        order_id: order.id, // CRITICAL: Use the real order ID
        name: name,
        description: description,
        image: "https://file-service-alpha.vercel.app/file/a8d8e3c0-362c-473d-82d2-282e366184e9/607e4d82-c86e-4171-aa3b-8575027588b3.png", 
        handler: (response: any) => {
            isPaymentSuccessful = true;
            onSuccess(response);
        },
        prefill: prefill,
        notes: notes, 
        theme: { color: color || "#0ea5e9" },
        modal: {
            ondismiss: () => {
                if (!isPaymentSuccessful) {
                    console.log("Payment modal dismissed by user.");
                    onFailure("Payment cancelled by user.");
                }
            }
        }
      };

      if (window.Razorpay) {
          const rzp1 = new window.Razorpay(options);
          rzp1.on('payment.failed', function (response: any){
                isPaymentSuccessful = false; // Just in case
                console.error("Razorpay Failure:", response.error);
                onFailure(response.error.description || "Payment Failed");
          });
          rzp1.open();
      } else {
          console.warn("Razorpay SDK not found.");
          onFailure("Payment Gateway not loaded.");
      }
  }

  private async createPaymentOrder(refId: string, amount: number, currency: string, notes?: any) {
      const createOrderFn = httpsCallable(functions, 'createRazorpayOrder');
      try {
          const result = await createOrderFn({
              amount,
              currency,
              receipt: refId,
              notes
          });
          return result.data;
      } catch (error: any) {
          console.error("createPaymentOrder Failed:", error);
          throw error;
      }
  }
}

export const paymentService = new PaymentService();
