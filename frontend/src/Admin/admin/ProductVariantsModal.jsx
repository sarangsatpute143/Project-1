import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import {
  addProductVariant,
  deleteProductVariant,
  updateProductVariant,
} from "../../services/api";
import { money } from "../../utils/format";
import { getErrorMessage, getRecordId } from "./adminHelpers";

const emptyVariant = {
  sku: "",
  size: "",
  color: "",
  material: "",
  price: "",
  compareAt: "",
  stock: "",
};

function VariantsModalContent({ product, onClose, onUpdated, showToast }) {
  const [form, setForm] = useState(emptyVariant);
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEscapeKey(!submitting, onClose);

  const productId = getRecordId(product);
  const variants = Array.isArray(product?.variants) ? product.variants : [];

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEdit(variant) {
    setEditingVariantId(getRecordId(variant));
    setForm({
      sku: variant.sku || "",
      size: variant.attributes?.size || "",
      color: variant.attributes?.color || "",
      material: variant.attributes?.material || "",
      price: variant.price ?? "",
      compareAt: variant.compareAt ?? "",
      stock: variant.stock ?? "",
    });
  }

  function resetForm() {
    setEditingVariantId(null);
    setForm(emptyVariant);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const payload = {
      sku: form.sku.trim().toUpperCase(),
      price: Number(form.price),
      compareAt: Number(form.compareAt || 0),
      stock: Math.max(0, Number(form.stock || 0)),
      attributes: {
        size: form.size.trim(),
        color: form.color.trim(),
        material: form.material.trim(),
      },
    };

    try {
      setSubmitting(true);

      let result;
      if (editingVariantId) {
        result = await updateProductVariant(
          productId,
          editingVariantId,
          payload,
        );
        showToast("Variant updated.");
      } else {
        result = await addProductVariant(productId, payload);
        showToast("Variant added.");
      }

      resetForm();
      await onUpdated(result?.product || null);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not save variant."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(variantId) {
    if (!variantId) return;

    try {
      setSubmitting(true);
      const result = await deleteProductVariant(productId, variantId);
      showToast("Variant removed.");
      if (editingVariantId === variantId) {
        resetForm();
      }
      await onUpdated(result?.product || null);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not remove variant."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="editor-overlay">
      <section
        className="product-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="variants-modal-title"
      >
        <div className="editor-header">
          <div>
            <h2 id="variants-modal-title">Variants — {product.name}</h2>
            <p>Manage SKUs, attributes, pricing, and stock per variant.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close variants dialog"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label>
              SKU
              <input
                type="text"
                name="sku"
                value={form.sku}
                onChange={handleChange}
                placeholder="Example: OATS-500G"
                required
              />
            </label>
            <label>
              Price (₹)
              <input
                type="number"
                name="price"
                value={form.price}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Compare At (₹)
              <input
                type="number"
                name="compareAt"
                value={form.compareAt}
                onChange={handleChange}
                min="0"
                step="0.01"
              />
            </label>
            <label>
              Stock
              <input
                type="number"
                name="stock"
                value={form.stock}
                onChange={handleChange}
                min="0"
                step="1"
                required
              />
            </label>
          </div>

          <div className="form-row-three">
            <label>
              Size
              <input
                type="text"
                name="size"
                value={form.size}
                onChange={handleChange}
                placeholder="M, 500g..."
              />
            </label>
            <label>
              Color
              <input
                type="text"
                name="color"
                value={form.color}
                onChange={handleChange}
                placeholder="Black, Red..."
              />
            </label>
            <label>
              Material
              <input
                type="text"
                name="material"
                value={form.material}
                onChange={handleChange}
                placeholder="Cotton, Steel..."
              />
            </label>
          </div>

          <div className="editor-actions">
            {editingVariantId && (
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
                disabled={submitting}
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              className="primary-button"
              disabled={submitting}
            >
              <Plus size={16} />
              {editingVariantId ? "Update Variant" : "Add Variant"}
            </button>
          </div>
        </form>

        {variants.length === 0 ? (
          <div className="empty-state">
            <p>No variants yet.</p>
            <small>Add a SKU variant above to track size or color stock.</small>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Attributes</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant) => {
                  const vid = getRecordId(variant);
                  const attrs = [
                    variant.attributes?.size,
                    variant.attributes?.color,
                    variant.attributes?.material,
                  ]
                    .filter(Boolean)
                    .join(" / ");

                  return (
                    <tr key={vid || variant.sku}>
                      <td>
                        <strong>{variant.sku}</strong>
                      </td>
                      <td>{attrs || "—"}</td>
                      <td>{money(variant.price)}</td>
                      <td>{variant.stock ?? 0}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            onClick={() => startEdit(variant)}
                            aria-label={`Edit variant ${variant.sku}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(vid)}
                            aria-label={`Delete variant ${variant.sku}`}
                            disabled={submitting}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/**
 * Modal for adding, editing, and removing product SKU variants.
 */
export default function ProductVariantsModal({
  product,
  onClose,
  onUpdated,
  showToast,
}) {
  if (!product) return null;

  return (
    <VariantsModalContent
      key={getRecordId(product)}
      product={product}
      onClose={onClose}
      onUpdated={onUpdated}
      showToast={showToast}
    />
  );
}
