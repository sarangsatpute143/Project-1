import { useCallback, useState } from "react";
import { getShippingRates } from "../services/api";
import type { CartItem, ShippingRate } from "../types";
import type { CheckoutFormState } from "./useCheckoutFlow";

/**
 * Queries Shippo carrier delivery estimates for the entered checkout address.
 */
export default function useCheckoutShipping(
  form: CheckoutFormState,
  items: CartItem[],
) {
  const [shippingBusy, setShippingBusy] = useState(false);
  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([]);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [shippingMessage, setShippingMessage] = useState("");

  const checkShipping = useCallback(async () => {
    setShippingBusy(true);
    setShippingMessage("");
    setShippingRates([]);
    setSelectedRate(null);

    const address = {
      name: form.name.trim(),
      street1: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      zip: form.pincode.trim(),
      country: "IN",
      phone: form.phone.trim(),
      email: form.email.trim(),
    };

    const cartItems = items.map((item) => ({
      name: item.name,
      quantity: item.qty,
    }));

    try {
      const response = await getShippingRates(address, cartItems);
      const rates = response.rates || [];
      setShippingRates(rates);
      if (rates.length > 0) {
        setSelectedRate(rates[0]);
      }
      setShippingMessage(
        rates.length
          ? "Select a preferred carrier quote from Shippo below."
          : "No carrier rates returned for this address.",
      );
    } catch (err) {
      setShippingMessage(
        err instanceof Error
          ? err.message
          : "Could not retrieve shipping estimates.",
      );
    } finally {
      setShippingBusy(false);
    }
  }, [form, items]);

  return {
    shippingBusy,
    shippingRates,
    selectedRate,
    setSelectedRate,
    shippingMessage,
    checkShipping,
  };
}
