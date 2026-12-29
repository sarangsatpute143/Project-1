import OrderSummary from "../components/cart/OrderSummary";
import CheckoutAddressSection from "../components/checkout/CheckoutAddressSection";
import CheckoutContactSection from "../components/checkout/CheckoutContactSection";
import CheckoutEmptyState from "../components/checkout/CheckoutEmptyState";
import CheckoutPaymentSection from "../components/checkout/CheckoutPaymentSection";
import CheckoutSubmitBar from "../components/checkout/CheckoutSubmitBar";
import CheckoutTrustBox from "../components/checkout/CheckoutTrustBox";
import { useAuth } from "../context/AuthContext";
import useCheckoutFlow from "../hooks/useCheckoutFlow";
import usePageTitle from "../hooks/usePageTitle";
import type { User } from "../types";
import "../css/CartCheckout.css";

function CheckoutPageContent({ user }: { user: User | null }) {
  const checkout = useCheckoutFlow(user);

  if (checkout.items.length === 0) {
    return <CheckoutEmptyState />;
  }

  return (
    <main className="checkout-page">
      <header className="checkout-header">
        <span className="checkout-eyebrow">Almost Yours</span>
        <h1>
          Secure <em>checkout.</em>
        </h1>
        <p>A few details, and we will take it from here.</p>
      </header>

      <div className="checkout-layout">
        <form
          id="checkout-form"
          className="checkout-form"
          onSubmit={checkout.handleSubmit}
        >
          <CheckoutContactSection
            form={checkout.form}
            updateField={checkout.updateField}
            updatePhone={checkout.updatePhone}
            busy={checkout.busy}
            otpCode={checkout.otpCode}
            setOtpCode={checkout.setOtpCode}
            otpSent={checkout.otpSent}
            otpVerified={checkout.otpVerified}
            otpBusy={checkout.otpBusy}
            otpMessage={checkout.otpMessage}
            requestOtp={checkout.requestOtp}
            confirmOtp={checkout.confirmOtp}
          />

          <CheckoutAddressSection
            form={checkout.form}
            updateField={checkout.updateField}
            updateAddress={checkout.updateAddress}
            busy={checkout.busy}
            savedAddresses={user?.addresses || []}
            onSelectSavedAddress={checkout.handleSelectSavedAddress}
            checkShipping={checkout.checkShipping}
            shippingBusy={checkout.shippingBusy}
            shippingMessage={checkout.shippingMessage}
            shippingRates={checkout.shippingRates}
            selectedRateId={checkout.selectedRate?.id || ""}
            onSelectRate={checkout.setSelectedRate}
          />

          <CheckoutPaymentSection
            form={checkout.form}
            updateField={checkout.updateField}
            busy={checkout.busy}
            couponInput={checkout.couponInput}
            setCouponInput={checkout.setCouponInput}
            appliedCoupon={checkout.appliedCoupon}
            couponBusy={checkout.couponBusy}
            couponMessage={checkout.couponMessage}
            handleApplyCoupon={checkout.handleApplyCoupon}
            handleRemoveCoupon={checkout.handleRemoveCoupon}
            walletPoints={checkout.walletPoints}
            usableWalletPoints={checkout.usableWalletPoints}
            useWalletPoints={checkout.useWalletPoints}
            onToggleWalletPoints={checkout.setUseWalletPoints}
          />

          {checkout.error && (
            <p role="alert" className="checkout-error">
              {checkout.error}
            </p>
          )}

          <CheckoutSubmitBar
            total={checkout.total}
            delivery={checkout.delivery}
            paymentMethod={checkout.form.paymentMethod}
            busy={checkout.busy}
          />
        </form>

        <aside className="cart-summary-aside">
          <OrderSummary
            items={checkout.items}
            checkout
            discount={checkout.couponDiscount}
            walletDiscount={checkout.walletDiscount}
            couponCode={checkout.appliedCoupon?.code}
            taxInfo={checkout.items.length > 0 ? checkout.taxInfo : null}
            selectedRate={checkout.selectedRate}
            formId="checkout-form"
          />

          <CheckoutTrustBox
            user={user}
            total={checkout.total}
            walletPoints={checkout.walletLoaded ? checkout.walletPoints : null}
          />
        </aside>
      </div>
    </main>
  );
}

/**
 * Checkout page orchestrating contact verification, delivery address, payment, and order summary.
 */
export default function CheckoutPage() {
  usePageTitle("Checkout");
  const { user } = useAuth();

  return (
    <CheckoutPageContent
      key={user?._id || user?.email || "guest"}
      user={user}
    />
  );
}
