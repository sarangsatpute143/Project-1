import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { categoryTiles } from "../../data/catalog";

/**
 * Displays clickable category cards that open the filtered product catalog.
 */
export default function CategoryTiles() {
  return (
    <div className="sf-category-grid">
      {categoryTiles.map((category, index) => {
        const targetHref =
          category.href ||
          `/products?category=${encodeURIComponent(category.name)}`;

        return (
          <Link
            key={category.name}
            to={targetHref}
            className="sf-category-card"
          >
            <img src={category.image} alt={category.name} loading="lazy" />
            <div className="sf-category-card-body">
              <span className="sf-category-index">0{index + 1}</span>
              <h3>{category.name}</h3>
              <p>{category.subtitle}</p>
            </div>
            <span className="sf-category-arrow" aria-hidden="true">
              <ArrowUpRight size={17} />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
