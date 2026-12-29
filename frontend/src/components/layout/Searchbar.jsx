import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import useDebounce from "../../hooks/useDebounce";
import { getProducts } from "../../services/api";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { money } from "../../utils/format";
import ProductImage from "../products/ProductImage";
import "../../css/SearchBar.css";

/**
 * Header product search input with debounced live autocomplete and full keyboard navigation.
 */
export default function SearchBar() {
  const { search: locationSearch } = useLocation();
  const urlSearch = new URLSearchParams(locationSearch).get("search") || "";
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [search, setSearch] = useState(urlSearch);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearch(urlSearch);
  }
  const [searchResult, setSearchResult] = useState({ query: "", items: [] });
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapperRef = useRef(null);
  const navigate = useNavigate();
  const debouncedQuery = useDebounce(search.trim(), 250);

  useEffect(() => {
    if (debouncedQuery.length < 2) return undefined;

    let isCancelled = false;

    getProducts({ search: debouncedQuery, limit: 5 })
      .then((list) => {
        if (!isCancelled) {
          setSearchResult({
            query: debouncedQuery,
            items: Array.isArray(list) ? list.slice(0, 5) : [],
          });
          setActiveIndex(-1);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setSearchResult({ query: debouncedQuery, items: [] });
          setActiveIndex(-1);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [debouncedQuery]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setActiveIndex(-1);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const showDropdown = open && debouncedQuery.length >= 2;
  const loading = showDropdown && searchResult.query !== debouncedQuery;
  const suggestions =
    showDropdown && searchResult.query === debouncedQuery
      ? searchResult.items
      : [];

  function handleSearch(e) {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      const selected = suggestions[activeIndex];
      const productId = selected._id || selected.id || selected.slug;
      setOpen(false);
      setActiveIndex(-1);
      navigate(`/products/${productId}`);
      return;
    }

    const trimmed = search.trim();
    if (trimmed) {
      setOpen(false);
      setActiveIndex(-1);
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    }
  }

  function handleInputKeyDown(event) {
    if (!showDropdown || suggestions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(suggestions.length - 1);
    }
  }

  const activeOptionId =
    activeIndex >= 0 && suggestions[activeIndex]
      ? `search-option-${activeIndex}`
      : undefined;

  return (
    <div className="search-bar-wrap" ref={wrapperRef}>
      <form onSubmit={handleSearch} className="search-bar" role="search">
        <button
          type="submit"
          className="search-submit-btn"
          aria-label="Search products"
        >
          <Search size={18} className="search-input-icon" aria-hidden="true" />
        </button>
        <input
          id="header-search-input"
          name="search"
          type="search"
          placeholder='Search "products"'
          aria-label="Search products"
          aria-expanded={showDropdown}
          aria-controls="search-suggestions-list"
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          value={search}
          onFocus={() => setOpen(true)}
          onKeyDown={handleInputKeyDown}
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
        />
      </form>

      {showDropdown && (
        <div
          id="search-suggestions-list"
          className="search-suggestions"
          role="listbox"
          aria-label="Search suggestions"
        >
          {loading ? (
            <p className="search-suggestion-empty">Searching...</p>
          ) : suggestions.length === 0 ? (
            <p className="search-suggestion-empty">
              No matching products for &ldquo;{debouncedQuery}&rdquo;
            </p>
          ) : (
            <>
              {suggestions.map((item, idx) => {
                const productId = item._id || item.id || item.slug;
                const thumb = getOptimizedImageUrl(
                  item.image || item.images?.[0],
                  { width: 80, height: 80, crop: "fill" },
                );
                const isActive = idx === activeIndex;
                return (
                  <Link
                    key={productId}
                    id={`search-option-${idx}`}
                    to={`/products/${productId}`}
                    className={`search-suggestion-item${isActive ? " is-active" : ""}`}
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      setOpen(false);
                      setActiveIndex(-1);
                    }}
                  >
                    <span className="search-suggestion-thumb">
                      <ProductImage src={thumb} alt={item.name} iconSize={16} />
                    </span>
                    <span className="search-suggestion-meta">
                      <strong>{item.name}</strong>
                      <small>{item.category}</small>
                    </span>
                    <strong className="search-suggestion-price">
                      {money(item.price)}
                    </strong>
                  </Link>
                );
              })}
              <Link
                to={`/products?search=${encodeURIComponent(debouncedQuery)}`}
                className="search-suggestion-all"
                onClick={() => {
                  setOpen(false);
                  setActiveIndex(-1);
                }}
              >
                View all results for &ldquo;{debouncedQuery}&rdquo;
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
