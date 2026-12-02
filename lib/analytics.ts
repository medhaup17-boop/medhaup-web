"use client";

import { getAttributionEventParams } from "@/lib/attribution";

export type AnalyticsEventParams = Record<string, unknown>;

const GOOGLE_ADS_CONTACT_CONVERSION =
  "AW-18607012445/D3orCPaztsMdEN30wahF";
const sentContactConversions = new Set<string>();

declare global {
  interface Window {
    gtag?: (command: "event", name: string, params: AnalyticsEventParams) => void;
  }
}

export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  item_category?: string;
  price?: number;
  quantity?: number;
};

type Checkout = {
  currency: "INR";
  value: number;
  items: AnalyticsItem[];
  checkout_type: "whatsapp_store" | "app";
};

type Purchase = {
  transaction_id: string;
  currency: "INR";
  value: number;
  items: AnalyticsItem[];
};

/** Send an event only when GA is configured and running in the browser. */
export function trackGAEvent(
  eventName: string,
  params: AnalyticsEventParams = {},
) {
  if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_GA_ID) return;

  try {
    window.gtag?.("event", eventName, {
      page_path: window.location.pathname,
      ...getAttributionEventParams(),
      ...params,
      send_to: process.env.NEXT_PUBLIC_GA_ID,
    });
  } catch {
    // Optional analytics must not turn a successful form submission into an error.
  }
}

/** Call only after Web3Forms accepts a contact enquiry, using its submission ID. */
export function trackContactConversion(submissionId: string) {
  const transactionId = submissionId.trim();
  if (
    typeof window === "undefined" ||
    typeof window.gtag !== "function" ||
    !transactionId ||
    transactionId.length > 64 ||
    sentContactConversions.has(transactionId)
  ) {
    return;
  }

  try {
    window.gtag("event", "conversion", {
      send_to: GOOGLE_ADS_CONTACT_CONVERSION,
      transaction_id: transactionId,
    });
    sentContactConversions.add(transactionId);
  } catch {
    // A blocked or failed tracking tag must not interrupt the contact form.
  }
}

export function trackBeginCheckout(checkout: Checkout) {
  trackGAEvent("begin_checkout", checkout);
}

/** Call only after the app or payment provider confirms payment. */
export function trackPurchase(purchase: Purchase) {
  trackGAEvent("purchase", purchase);
}
