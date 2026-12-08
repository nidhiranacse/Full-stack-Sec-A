
import { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const loaderRef = useRef(null);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);

  const loadProducts = async () => {
    if (loadingRef.current || !hasMoreRef.current) {
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `https://dummyjson.com/products?limit=10&skip=${(page - 1) * 10}`
      );

      if (!response.ok) {
        throw new Error("Failed to load products");
      }

      const data = await response.json();

      setProducts((prev) => [...prev, ...data.products]);

      const more = page * 10 < data.total;

      setHasMore(more);
      hasMoreRef.current = more;

      setPage((prev) => prev + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadProducts();
        }
      },
      {
        root: null,
        threshold: 0.5,
      }
    );

    if (loaderRef.current) {
      observer.observe(loaderRef.current);
    }

    return () => observer.disconnect();
  }, [page]);

  return (
    <div className="container">
      <h1>Infinite Scrolling Product List</h1>
      <p className="subtitle">Scroll down to discover more products</p>

      <div className="product-list">
        {products.map((product) => (
          <div key={product.id} className="product">
            <img
              src={product.thumbnail}
              alt={product.title}
            />
            <h3>{product.title}</h3>
            <p>Price: ${product.price}</p>
          </div>
        ))}
      </div>

      <div ref={loaderRef} className="loader">
        {loading && <p>Loading products...</p>}

        {error && (
          <div>
            <p>{error}</p>
            <button onClick={loadProducts}>Retry</button>
          </div>
        )}

        {!hasMore && <p>End of product list.</p>}
      </div>
    </div>
  );
}

export default App;
