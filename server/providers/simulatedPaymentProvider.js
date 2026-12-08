/**
 * Payment provider interface.
 * The only implementation in this prototype is a local simulator. It never
 * contacts a payment network, never stores card data and never moves money.
 */
export function createSimulatedPaymentProvider() {
  let counter = 0;
  const nextRef = () => {
    counter += 1;
    return `sim_pay_${Date.now().toString(36)}_${counter}`;
  };

  return {
    name: 'simulated',
    simulated: true,
    createPaymentIntent({ reference, amountCents, currency = 'USD' }) {
      return {
        provider: 'simulated',
        paymentRef: nextRef(),
        status: 'PENDING',
        amountCents,
        currency,
        checkoutLabel: 'SIMULATED PAYMENT — no money is moved',
        reference,
      };
    },
    confirmPayment({ paymentRef }) {
      if (!paymentRef) throw new Error('paymentRef is required');
      return {
        provider: 'simulated',
        paymentRef,
        status: 'CONFIRMED',
        simulated: true,
        note: 'Simulated confirmation only. No real payment was received.',
      };
    },
    reversePayment({ paymentRef, reason }) {
      if (!paymentRef) throw new Error('paymentRef is required');
      return {
        provider: 'simulated',
        paymentRef,
        status: 'REVERSED',
        simulated: true,
        reason: reason || 'Simulated reversal',
      };
    },
  };
}
