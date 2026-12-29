import { getCloudinarySrcSet } from "../../utils/cloudinary";
import ProductImage from "./ProductImage";

export interface ProductGalleryProps {
  productName: string;
  activeImage: string;
  galleryImages?: string[];
  onSelectImage: (imgUrl: string) => void;
}

/**
 * Product photo gallery with active main preview and thumbnail switcher.
 */
export default function ProductGallery({
  productName,
  activeImage,
  galleryImages = [],
  onSelectImage,
}: ProductGalleryProps) {
  const mainSrcSet = getCloudinarySrcSet(activeImage, [480, 800, 1200]);

  return (
    <div className="sf-gallery">
      <div className="sf-gallery-main">
        <ProductImage
          src={activeImage}
          srcSet={mainSrcSet}
          sizes="(max-width: 820px) 100vw, 520px"
          alt={productName}
          fallbackClassName="sf-image-placeholder"
          iconSize={44}
          loading="eager"
        />
      </div>

      {galleryImages.length > 1 && (
        <div className="sf-gallery-thumbs">
          {galleryImages.map((imgUrl, idx) => (
            <button
              type="button"
              key={`${imgUrl}-${idx}`}
              className={
                activeImage === imgUrl ? "sf-thumb is-active" : "sf-thumb"
              }
              onClick={() => onSelectImage(imgUrl)}
              aria-label={`View image ${idx + 1} of ${productName}`}
            >
              <ProductImage
                src={imgUrl}
                alt={`${productName} ${idx + 1}`}
                iconSize={20}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
