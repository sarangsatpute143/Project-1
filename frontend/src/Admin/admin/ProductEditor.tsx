import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { X } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import useFocusTrap from "../../hooks/useFocusTrap";
import type { Product } from "../../types";
import { money } from "../../utils/format";
import ProductImageUploader, { type PreviewImageItem } from "./ProductImageUploader";

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function buildInitialForm(product: Product | null, firstCategory: string) {
  if (!product) {
    return {
      name: "",
      description: "",
      category: firstCategory,
      price: "",
      compareAt: "",
      stock: "",
      badge: "",
    };
  }

  return {
    name: product.name || "",
    description: product.description || "",
    category: product.category || firstCategory,
    price: product.price ?? "",
    compareAt: product.compareAt || "",
    stock: product.stock ?? "",
    badge: product.badge || "",
  };
}

function buildInitialImages(product: Product | null): PreviewImageItem[] {
  if (!product) return [];
  const savedImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image || product.imageUrl].filter((u): u is string => Boolean(u));

  return savedImages.slice(0, MAX_IMAGES).map((url) => ({
    url,
    file: null,
  }));
}

export interface ProductEditorProps {
  isOpen: boolean;
  product: Product | null;
  categories?: string[];
  onClose: () => void;
  onSave: (formData: FormData) => void;
  saving?: boolean;
  uploadProgress?: number | null;
}

function ProductEditorForm({
  product,
  categories,
  onClose,
  onSave,
  saving = false,
  uploadProgress = null,
}: Omit<ProductEditorProps, "isOpen"> & { categories: string[] }) {
  const firstCategory = categories[0] || "";
  const [formData, setFormData] = useState(() =>
    buildInitialForm(product, firstCategory),
  );
  const [images, setImages] = useState<PreviewImageItem[]>(() =>
    buildInitialImages(product),
  );
  const [imageError, setImageError] = useState("");
  const dialogRef = useRef<HTMLElement | null>(null);

  useEscapeKey(!saving, onClose);
  useFocusTrap(true, dialogRef);

  useEffect(() => {
    return () => {
      images.forEach((image) => {
        if (image.file) URL.revokeObjectURL(image.url);
      });
    };
  }, [images]);

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || []);
    const availableSlots = MAX_IMAGES - images.length;

    const validImages = selectedFiles.filter((file) =>
      file.type.startsWith("image/"),
    );
    const smallImages = validImages.filter(
      (file) => file.size <= MAX_IMAGE_SIZE,
    );
    const acceptedImages = smallImages.slice(0, availableSlots);

    const newImages: PreviewImageItem[] = acceptedImages.map((file) => ({
      url: URL.createObjectURL(file),
      file,
    }));

    setImages((currentImages) => [...currentImages, ...newImages]);

    let nextError = "";
    if (validImages.length !== selectedFiles.length) {
      nextError = "Please select valid image files.";
    } else if (smallImages.length !== validImages.length) {
      nextError = "Each image must be smaller than 5 MB.";
    } else if (smallImages.length > availableSlots) {
      nextError = "You can upload a maximum of 5 images.";
    }

    setImageError(nextError);
    event.target.value = "";
  }

  function handleRemoveImage(index: number) {
    setImages((currentImages) => {
      const selectedImage = currentImages[index];
      if (selectedImage?.file) {
        URL.revokeObjectURL(selectedImage.url);
      }
      return currentImages.filter((_, i) => i !== index);
    });
    setImageError("");
  }

  function handleMoveImage(index: number, delta: -1 | 1) {
    setImages((currentImages) => {
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= currentImages.length) {
        return currentImages;
      }
      const next = [...currentImages];
      const [moved] = next.splice(index, 1);
      next.splice(nextIndex, 0, moved);
      return next;
    });
  }

  const price = Number(formData.price) || 0;
  const compareAt = Number(formData.compareAt) || 0;
  const hasDiscount = compareAt > price && price > 0;
  const discountPercent = hasDiscount
    ? Math.round((1 - price / compareAt) * 100)
    : 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const uploadData = new FormData();
    uploadData.append("name", formData.name);
    uploadData.append("description", formData.description);
    uploadData.append("category", formData.category);
    uploadData.append("price", String(price));
    uploadData.append("compareAt", String(compareAt));
    uploadData.append("stock", String(Number(formData.stock || 0)));
    uploadData.append("badge", formData.badge);

    const existingImages = images
      .filter((image) => !image.file)
      .map((image) => image.url);
    uploadData.append("existingImages", JSON.stringify(existingImages));

    images
      .filter((image): image is { url: string; file: File } => Boolean(image.file))
      .forEach((image) => {
        uploadData.append("images", image.file);
      });

    const productId = product?._id ?? product?.id;
    if (productId) {
      uploadData.append("_id", String(productId));
    }

    onSave(uploadData);
  }

  const buttonText = saving
    ? "Saving..."
    : product
      ? "Update Product"
      : "Save Product";

  return (
    <div className="editor-overlay">
      <section
        ref={dialogRef}
        className="product-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
      >
        <div className="editor-header">
          <div>
            <h2 id="product-editor-title">
              {product ? "Edit Product" : "Add New Product"}
            </h2>
            <p>Enter your product information below.</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close editor"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label>
            Product Name
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter product name"
              required
            />
          </label>

          <label>
            Description
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter product description"
              rows={4}
            />
          </label>

          <label>
            Category
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
            >
              <option value="">Select Category</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <div className="form-row">
            <label>
              Selling Price (₹)
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="Enter selling price"
                min="0"
                step="0.01"
                required
              />
            </label>

            <label>
              Stock Quantity
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                placeholder="Enter stock"
                min="0"
                step="1"
                required
              />
            </label>
          </div>

          <label>
            Compare-At / MRP Price (₹, optional)
            <input
              type="number"
              name="compareAt"
              value={formData.compareAt}
              onChange={handleChange}
              placeholder="Higher original price to show a discount badge"
              min="0"
              step="0.01"
            />
          </label>

          {hasDiscount && (
            <div className="discount-preview">
              <p>Original MRP: {money(compareAt)}</p>
              <p>Savings: {discountPercent}% OFF</p>
              <strong>Selling Price: {money(price)}</strong>
            </div>
          )}

          <ProductImageUploader
            images={images}
            maxImages={MAX_IMAGES}
            imageError={imageError}
            saving={saving}
            uploadProgress={uploadProgress}
            onSelectFiles={handleImageChange}
            onRemoveImage={handleRemoveImage}
            onMoveImage={handleMoveImage}
          />

          <label>
            Product Badge
            <input
              type="text"
              name="badge"
              value={formData.badge}
              onChange={handleChange}
              placeholder="Example: Best Seller"
            />
          </label>

          <div className="editor-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button type="submit" className="primary-button" disabled={saving}>
              {buttonText}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/**
 * Modal editor for creating or updating products.
 */
export default function ProductEditor({
  isOpen,
  product,
  categories = [],
  onClose,
  onSave,
  saving = false,
  uploadProgress = null,
}: ProductEditorProps) {
  if (!isOpen) return null;

  const editorKey = product?._id ?? product?.id ?? "new";

  return (
    <ProductEditorForm
      key={editorKey}
      product={product}
      categories={categories}
      onClose={onClose}
      onSave={onSave}
      saving={saving}
      uploadProgress={uploadProgress}
    />
  );
}
