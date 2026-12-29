import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import type { ChangeEvent } from "react";
import { getOptimizedImageUrl } from "../../utils/cloudinary";

export interface PreviewImageItem {
  url: string;
  file: File | null;
}

export interface ProductImageUploaderProps {
  images: PreviewImageItem[];
  maxImages: number;
  imageError?: string;
  saving?: boolean;
  uploadProgress?: number | null;
  onSelectFiles: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
  onMoveImage?: (index: number, delta: -1 | 1) => void;
}

/**
 * Multi-image picker and preview grid used inside Admin ProductEditor,
 * supporting image reordering (first image becomes Cover) and upload progress.
 */
export default function ProductImageUploader({
  images,
  maxImages,
  imageError = "",
  saving = false,
  uploadProgress = null,
  onSelectFiles,
  onRemoveImage,
  onMoveImage,
}: ProductImageUploaderProps) {
  return (
    <div className="image-upload">
      <label>
        Product Images ({images.length}/{maxImages})
        <small>
          Upload up to {maxImages} images (max 5 MB each). First image is the
          storefront cover.
        </small>
      </label>

      <label className="image-upload-button">
        <ImagePlus size={22} aria-hidden="true" />
        <span>Choose Product Images</span>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={onSelectFiles}
          disabled={images.length >= maxImages || saving}
        />
      </label>

      {saving && uploadProgress !== null && (
        <div
          className="upload-progress-wrap"
          role="progressbar"
          aria-valuenow={uploadProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="upload-progress-bar"
            style={{ width: `${uploadProgress}%` }}
          />
          <span>Uploading images... {uploadProgress}%</span>
        </div>
      )}

      {imageError && <p role="alert">{imageError}</p>}

      <div className="image-preview-grid">
        {images.map((image, index) => (
          <div className="image-preview-item" key={`${image.url}-${index}`}>
            <img
              src={image.file ? image.url : getOptimizedImageUrl(image.url)}
              alt={`Product preview ${index + 1}`}
            />

            {index === 0 && <span className="image-cover-badge">Cover</span>}

            <div className="image-preview-actions">
              {onMoveImage && index > 0 && (
                <button
                  type="button"
                  onClick={() => onMoveImage(index, -1)}
                  disabled={saving}
                  aria-label={`Move image ${index + 1} left`}
                >
                  <ArrowLeft size={13} aria-hidden="true" />
                </button>
              )}

              {onMoveImage && index < images.length - 1 && (
                <button
                  type="button"
                  onClick={() => onMoveImage(index, 1)}
                  disabled={saving}
                  aria-label={`Move image ${index + 1} right`}
                >
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                className="is-remove"
                onClick={() => onRemoveImage(index)}
                disabled={saving}
                aria-label={`Remove image ${index + 1}`}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {images.length === 0 && <p>No images selected yet.</p>}
    </div>
  );
}
