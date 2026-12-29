import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ProductDetailEmptyState from "../components/products/ProductDetailEmptyState";
import ProductGallery from "../components/products/ProductGallery";
import ProductPurchasePanel from "../components/products/ProductPurchasePanel";
import ProductReviews from "../components/products/ProductReviews";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { useWishlist } from "../context/WishlistContext";
import usePageTitle from "../hooks/usePageTitle";
import useProductDetail from "../hooks/useProductDetail";
import "../css/StorefrontPages.css";
import "../css/ProductDetail.css";

/**
 * Product detail page composing gallery, purchase controls, delivery check, and reviews.
 */
export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { isSaved, toggleSaved } = useWishlist();

  const {
    product,
    reviews,
    loading,
    error,
    selectedVariant,
    quantity,
    setQuantity,
    setSelectedImage,
    selectVariant,
    addReview,
    removeReview,
    galleryImages,
    activeImage,
    activePrice,
    activeCompareAt,
    activeStock,
    hasDiscount,
    discountPercent,
  } = useProductDetail(id);

  usePageTitle(product?.name || "Product Details");

  if (loading) {
    return (
      <main className="sf-page">
        <p className="sf-status">Loading product...</p>
      </main>
    );
  }

  if (error || !product) {
    return <ProductDetailEmptyState error={error} />;
  }

  const routeId = id || "";
  const productRecordId = String(product._id || product.id || routeId);
  const savedInWishlist = isSaved(productRecordId);
  const totalReviewCount = Math.max(
    Number(product.reviews || 0),
    reviews.length,
  );

  function handleAddToCart() {
    if (!product) return;
    try {
      addItem(
        {
          ...product,
          price: activePrice,
          stock: activeStock,
          image: activeImage,
          ...(selectedVariant
            ? {
                variantId: selectedVariant._id,
                variantSku: selectedVariant.sku,
              }
            : {}),
        },
        quantity,
      );
      showToast(`${product.name} added to cart.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not add item to cart.",
      );
    }
  }

  async function handleToggleWishlist() {
    if (!product) return;
    if (!isAuthenticated) {
      navigate(`/login?redirect=/products/${encodeURIComponent(routeId)}`);
      return;
    }

    try {
      const res = await toggleSaved(product);
      showToast(res?.message || "Wishlist updated.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update wishlist.",
      );
    }
  }

  return (
    <main className="sf-page">
      <div className="sf-breadcrumb">
        <Link to="/products" className="sf-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Catalog
        </Link>
      </div>

      <section className="sf-product-layout">
        <ProductGallery
          productName={product.name}
          activeImage={activeImage}
          galleryImages={galleryImages}
          onSelectImage={setSelectedImage}
        />

        <ProductPurchasePanel
          product={product}
          routeId={routeId}
          reviewsCount={totalReviewCount}
          selectedVariant={selectedVariant}
          onSelectVariant={selectVariant}
          activePrice={activePrice}
          activeCompareAt={activeCompareAt}
          activeStock={activeStock}
          hasDiscount={hasDiscount}
          discountPercent={discountPercent}
          quantity={quantity}
          onQuantityChange={setQuantity}
          savedInWishlist={savedInWishlist}
          onAddToCart={handleAddToCart}
          onToggleWishlist={handleToggleWishlist}
        />
      </section>

      <ProductReviews
        productId={product._id || routeId}
        routeId={routeId}
        reviews={reviews}
        onReviewAdded={addReview}
        onReviewDeleted={removeReview}
      />
    </main>
  );
}
