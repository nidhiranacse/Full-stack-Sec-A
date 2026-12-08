import React, { useState, useEffect, useRef, useCallback } from "react";

function ProductList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const pageRef = useRef(1);
  const loadingRef = useRef(false);
  const observerRef = useRef(null);
  const bottomRef = useRef(null);

  // Fetch products from paginated API
  const loadProducts = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;

    loadingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch(
        `/api/products?page=${pageRef.current}`
      );

      const data = await response.json();

      setProducts(prev => [...prev, ...data.products]);

      pageRef.current += 1;
      setHasMore(data.products.length > 0 && data.hasMore);
    } catch (error) {
      console.error("Error loading products:", error);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [hasMore]);

  // Load first page
  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Intersection Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting) {
          loadProducts();
        }
      },
      { threshold: 1 }
    );

    observerRef.current = observer;

    if (bottomRef.current) {
      observer.observe(bottomRef.current);
    }

    return () => observer.disconnect();
  }, [loadProducts]);

  return (
    <div>
      <h2>Product List</h2>

      {products.map(product => (
        <div key={product.id}>
          {product.name}
        </div>
      ))}

      <div ref={bottomRef}></div>

      {loading && <p>Loading products...</p>}

      {!hasMore && <p>No more products available.</p>}
    </div>
  );
}

export default ProductList;