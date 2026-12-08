import React, { useState, useEffect } from "react";

function ProductList() {

  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // Function to fetch products
  const loadProducts = async () => {

    setLoading(true);

    const response = await fetch(
      `https://dummyjson.com/products?limit=10&skip=${page * 10}`
    );

    const data = await response.json();

    setProducts([...products, ...data.products]);

    setPage(page + 1);

    setHasMore(
      (page + 1) * 10 < data.total
    );

    setLoading(false);
  };

  // Load first products
  useEffect(() => {
    loadProducts();
  }, []);

  // Detect scrolling using IntersectionObserver
  useEffect(() => {

    const observer = new IntersectionObserver((entries) => {

      if (entries[0].isIntersecting && !loading && hasMore) {
        loadProducts();
      }

    });

    const lastElement = document.querySelector("#last");

    if (lastElement) {
      observer.observe(lastElement);
    }

    return () => observer.disconnect();

  }, [products, loading, hasMore]);

  return (
    <div>

      <h2>Product List</h2>

      {products.map((item, index) => (

        <div
          key={item.id}
          id={index === products.length - 1 ? "last" : ""}
        >
          <h3>{item.title}</h3>
          <p>Price: ${item.price}</p>
        </div>

      ))}

      {loading && <h3>Loading...</h3>}

      {!hasMore && <h3>No more products!</h3>}

    </div>
  );
}

export default ProductList;
