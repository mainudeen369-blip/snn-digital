export type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve();
      script.onerror = () => {
        loading = null;
        reject(new Error("Could not load Razorpay. Check your connection and try again."));
      };
      document.body.appendChild(script);
    });
  }
  return loading;
}

/** Opens the Razorpay window; resolves with the signed result the server must verify. */
export async function payWithRazorpay(options: {
  keyId: string;
  orderId: string;
  amount: number;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
}) {
  await loadCheckout();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Razorpay is unavailable");
  return new Promise<RazorpayResult>((resolve, reject) => {
    const checkout = new Razorpay({
      key: options.keyId,
      order_id: options.orderId,
      amount: options.amount,
      currency: "INR",
      name: options.name,
      description: options.description,
      prefill: options.prefill,
      theme: { color: "#C9A227" },
      handler: resolve,
      modal: { ondismiss: () => reject(new Error("Payment was cancelled")) },
    });
    checkout.on("payment.failed", (response) =>
      reject(new Error(response.error?.description || "Payment failed")),
    );
    checkout.open();
  });
}
