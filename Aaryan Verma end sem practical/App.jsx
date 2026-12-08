import React, { useCallback, useEffect, useRef, useState } from "react";

const PAGE_SIZE = 12;
const PRODUCTS_URL = "https://dummyjson.com/products";

function ProductCard({ product }) {
  return (
    <article className="product-card">
      <div className="product-image">
        <img src={product.thumbnail} alt={product.title} loading="lazy" />
        <span className="category-tag">{product.category}</span>
      </div>
      <div className="product-info">
        <div className="product-heading">
          <h2>{product.title}</h2>
          <span className="price">${product.price.toFixed(2)}</span>
        </div>
        <p>{product.description}</p>
        <div className="product-meta">
          <span className="rating" aria-label={`Rated ${product.rating} out of 5`}>
            ★ <span>{product.rating.toFixed(1)}</span>
          </span>
          <span>{product.stock} in stock</span>
        </div>
      </div>
    </article>
  );
}

function LoadingIndicator({ initial = false }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{initial ? "Finding good things…" : "Loading more finds…"}</span>
    </div>
  );
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const sentinelRef = useRef(null);
  const inFlightRef = useRef(false);
  const startedRef = useRef(false);

  const loadNextPage = useCallback(async () => {
    if (inFlightRef.current || !hasMore) return;

    inFlightRef.current = true;
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${PRODUCTS_URL}?limit=${PAGE_SIZE}&skip=${products.length}`,
      );
      if (!response.ok) {
        throw new Error(`The product service responded with ${response.status}.`);
      }

      const data = await response.json();
      if (
        !Array.isArray(data.products) ||
        typeof data.total !== "number" ||
        data.products.some((product) => typeof product.id !== "number")
      ) {
        throw new Error("The product service returned an unexpected response.");
      }

      setProducts((current) => [...current, ...data.products]);
      setHasMore(data.products.length > 0 && products.length + data.products.length < data.total);
    } catch (requestError) {
      setError(requestError.message || "Could not load products. Please try again.");
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [hasMore, products.length]);

  useEffect(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      void loadNextPage();
    }
  }, [loadNextPage]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || loading || error) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void loadNextPage();
        }
      },
      { rootMargin: "240px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [error, hasMore, loadNextPage, loading]);

  return (
    <main className="page-shell">
      <header className="site-header">
        <a className="wordmark" href="#" aria-label="Goods home">
          goods<span>.</span>
        </a>
        <span className="header-note">A little more of what you love.</span>
        <span className="header-mark" aria-hidden="true">✳</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">THE EVERYDAY EDIT</p>
        <h1 id="page-title">Thoughtful finds,<br />without the endless search.</h1>
        <p className="intro-copy">
          A considered collection of things worth bringing home.
        </p>
        <div className="collection-note">
          <span className="collection-dot" />
          <span>THE GOODS COLLECTION</span>
          <span className="note-line" />
          <span>JUST FOR YOU</span>
        </div>
      </section>

      <section className="collection" aria-label="Products">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CURATED FOR YOUR DAY</p>
            <h2>Good things, in no particular order</h2>
          </div>
          <span className="items-count">
            {products.length > 0 ? `${products.length} FINDS` : "A FRESH EDIT"}
          </span>
        </div>

        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {error && (
          <div className="error-state" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => void loadNextPage()}>
              Try again <span aria-hidden="true">↗</span>
            </button>
          </div>
        )}

        {loading && <LoadingIndicator initial={products.length === 0} />}
        {!loading && !error && !hasMore && (
          <p className="end-state" role="status">
            <span aria-hidden="true">✳</span> You’re all caught up. That’s the whole collection.
          </p>
        )}

        <div className="scroll-sentinel" ref={sentinelRef} aria-hidden="true" />
      </section>

      <footer className="site-footer">
        <span>GOODS, GATHERED WITH CARE</span>
        <span>MADE FOR THE MOMENTS IN BETWEEN <span aria-hidden="true">✳</span></span>
      </footer>
    </main>
  );
}
