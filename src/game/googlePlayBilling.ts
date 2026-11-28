import { Capacitor } from '@capacitor/core';
import { NativePurchases, PURCHASE_TYPE, type Product } from '@capgo/native-purchases';

/**
 * Karachi Bike Runner — Real Google Play Billing Integration (Android AAB Only)
 *
 * Powered by @capgo/native-purchases (Capgo Capacitor Native In-App Purchases).
 * Strictly runs ONLY on the native Android app (never dummy-purchases in Web preview).
 *
 * Exact Google Play Console Product IDs:
 * 1. diamond_60      -> 60 Diamond
 * 2. diamond_325     -> 325 Diamond
 * 3. diamond_860     -> 860 / 660 Diamond Pack
 * 4. diamond_1800    -> 1800 / 1900 Diamond Pack
 * 5. diamond_3650    -> 3650 / 3850 Diamond Pack
 * 6. diamond_10500   -> 10500 Diamond Pack
 * 7. royal_pass      -> Royal Pass
 * 8. royal_pass_plus -> Royal Pass Plus
 */

export type GooglePlayProductId =
  | 'diamond_60'
  | 'diamond_325'
  | 'diamond_860'
  | 'diamond_1800'
  | 'diamond_3650'
  | 'diamond_10500'
  | 'royal_pass'
  | 'royal_pass_plus';

export const ALL_GOOGLE_PLAY_PRODUCT_IDS: GooglePlayProductId[] = [
  'diamond_60',
  'diamond_325',
  'diamond_860',
  'diamond_1800',
  'diamond_3650',
  'diamond_10500',
  'royal_pass',
  'royal_pass_plus',
];

export const ROYAL_PASS_GOOGLE_PLAY_PRODUCT_IDS = {
  royalPass: 'royal_pass' as GooglePlayProductId,
  royalPassPlus: 'royal_pass_plus' as GooglePlayProductId,
} as const;

export interface GooglePlayPurchaseResult {
  ok: boolean;
  productId: GooglePlayProductId;
  purchaseToken?: string;
  orderId?: string;
  canceled?: boolean;
  unavailableOnWeb?: boolean;
  errorMessage?: string;
}

let billingInitPromise: Promise<boolean> | null = null;
let purchaseInFlight = false;
const cachedProductsById = new Map<string, Product>();
const creditedPurchaseTokens = new Set<string>();

/**
 * Returns true strictly when running inside the native Android Capacitor app (AAB/APK)
 * with the NativePurchases billing plugin available. Always false in Web preview.
 */
export function isAndroidGooglePlayBillingAvailable(): boolean {
  try {
    return (
      Capacitor.isNativePlatform() &&
      Capacitor.getPlatform() === 'android' &&
      Capacitor.isPluginAvailable('NativePurchases')
    );
  } catch {
    return false;
  }
}

/**
 * Deterministic non-PII obfuscated account identifier (<= 64 chars) for Google Play Billing
 * ObfuscatedAccountId. Never passes raw email or personal info.
 */
function buildObfuscatedAccountToken(uid?: string): string | undefined {
  const clean = (uid || '').trim();
  if (!clean) return undefined;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `kbr_${hex1}${hex2}`.slice(0, 64);
}

/**
 * Initializes Google Play Billing once on Android native app startup and pre-fetches all 8 SKUs.
 * Safe no-op returning false in Web preview.
 */
export function initializeGooglePlayBilling(): Promise<boolean> {
  if (billingInitPromise) return billingInitPromise;

  billingInitPromise = (async () => {
    if (!isAndroidGooglePlayBillingAvailable()) {
      return false;
    }
    try {
      await NativePurchases.configure({ autoFinishTransactions: true });
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) {
        billingInitPromise = null;
        return false;
      }
      try {
        const { products } = await NativePurchases.getProducts({
          productIdentifiers: ALL_GOOGLE_PLAY_PRODUCT_IDS,
          productType: PURCHASE_TYPE.INAPP,
        });
        for (const p of products || []) {
          if (p?.identifier) {
            cachedProductsById.set(p.identifier, p);
          }
        }
      } catch {
        // Product preload can retry on purchase click
      }
      return true;
    } catch {
      billingInitPromise = null;
      return false;
    }
  })();

  return billingInitPromise;
}

/**
 * Launches the real Google Play Billing payment sheet for the given exact product ID.
 * - Android native app only: opens Google Play popup, verifies purchaseState === "1" (PURCHASED),
 *   and auto-consumes + acknowledges the purchase so players can buy again.
 * - Web preview: immediately returns { ok: false, unavailableOnWeb: true } with zero dummy billing.
 * - Cancel / fail / pending: returns { ok: false, errorMessage: 'Payment Failed' } and grants nothing.
 */
export async function purchaseGooglePlayProduct(
  productId: GooglePlayProductId,
  userUid?: string
): Promise<GooglePlayPurchaseResult> {
  if (!isAndroidGooglePlayBillingAvailable()) {
    return {
      ok: false,
      productId,
      unavailableOnWeb: true,
      errorMessage: 'Payment Failed',
    };
  }

  if (purchaseInFlight) {
    return {
      ok: false,
      productId,
      errorMessage: 'Payment Failed',
    };
  }

  purchaseInFlight = true;
  try {
    const initialized = await initializeGooglePlayBilling();
    if (!initialized) {
      return {
        ok: false,
        productId,
        errorMessage: 'Payment Failed',
      };
    }

    // Fetch fresh product metadata so Google Play Billing 8.x one-time offerToken is always fresh
    let offerToken: string | undefined;
    try {
      const { product } = await NativePurchases.getProduct({
        productIdentifier: productId,
        productType: PURCHASE_TYPE.INAPP,
      });
      if (product?.identifier) {
        cachedProductsById.set(product.identifier, product);
        if (product.offerToken) {
          offerToken = product.offerToken;
        }
      }
    } catch {
      const cached = cachedProductsById.get(productId);
      if (cached?.offerToken) {
        offerToken = cached.offerToken;
      }
    }

    const appAccountToken = buildObfuscatedAccountToken(userUid);

    const tx = await NativePurchases.purchaseProduct({
      productIdentifier: productId,
      productType: PURCHASE_TYPE.INAPP,
      ...(offerToken ? { offerToken } : {}),
      ...(appAccountToken ? { appAccountToken } : {}),
      isConsumable: true,
      autoAcknowledgePurchases: true,
    });

    // Strictly verify completed Google Play purchase (Android purchaseState === "1" means PURCHASED)
    const token = (tx?.purchaseToken || tx?.transactionId || '').trim();
    const isPurchasedState = tx?.purchaseState === '1';
    const matchesProduct = tx?.productIdentifier === productId;

    if (!tx || !matchesProduct || !isPurchasedState || !token) {
      return {
        ok: false,
        productId,
        errorMessage: 'Payment Failed',
      };
    }

    // Guard against duplicate crediting of the same Google Play purchase token
    if (creditedPurchaseTokens.has(token)) {
      return {
        ok: false,
        productId,
        errorMessage: 'Payment Failed',
      };
    }

    creditedPurchaseTokens.add(token);

    return {
      ok: true,
      productId,
      purchaseToken: token,
      orderId: tx.orderId,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    return {
      ok: false,
      productId,
      canceled: code === 'USER_CANCELED',
      errorMessage: 'Payment Failed',
    };
  } finally {
    purchaseInFlight = false;
  }
}
