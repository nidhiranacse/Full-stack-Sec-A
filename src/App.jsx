
import React, { useState } from "react";
import "./App.css";

function App() {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(127);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  
const handleLike = async () => {
  const previousLiked = liked;
  const previousCount = likeCount;

  const newLiked = !previousLiked;

  // Update UI immediately
  setLiked(newLiked);
  setLikeCount(
    newLiked ? previousCount + 1 : previousCount - 1
  );

  setLoading(true);
  setMessage("");

  try {
    // Simulate successful API request
    await new Promise((resolve) => {
      setTimeout(resolve, 1000);
    });

    setMessage(
      newLiked
        ? "You liked this post successfully!"
        : "You unliked this post successfully!"
    );

  } catch (error) {
    // Rollback
    setLiked(previousLiked);
    setLikeCount(previousCount);

    setMessage("Request failed! Previous state restored.");

  } finally {
    setLoading(false);
  }
};


  return (
    <div className="app">

      {/* Navbar */}
      <nav className="navbar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          SocialSpace
        </div>

        <span className="nav-label">React Demo</span>
      </nav>

      {/* Main Content */}
      <main className="main-content">

        <div className="heading">
          <span className="eyebrow">
            INTERACTIVE EXPERIENCE
          </span>

          <h1>Optimistic UI</h1>

          <p>
            A faster, smoother way to interact.
            Changes appear instantly.
          </p>
        </div>

        {/* Post Card */}
        <div className="post-card">

          <div className="post-header">
            <div className="avatar">S</div>

            <div className="user-info">
              <h3>Sarah Johnson</h3>
              <span>Product Designer · 2 hours ago</span>
            </div>

            <button className="more-button">
              ···
            </button>
          </div>

          <div className="post-image">
            <div className="image-content">
              <span className="image-tag">
                DAILY INSPIRATION
              </span>

              <h2>
                Make today<br />
                beautiful.
              </h2>

              <p>Small moments. Big memories.</p>

              <span className="image-decoration">✦</span>
            </div>
          </div>

          <div className="post-body">

            {/* Like Count */}
            <div className="post-stats">
              <span>✨ Community love</span>
              <span>{likeCount} likes</span>
            </div>

            <div className="post-divider"></div>

            {/* Like / Unlike Button */}
            <button
              className={`like-button ${liked ? "liked" : ""}`}
              onClick={handleLike}
              disabled={loading}
            >
              <span className="heart">
                {liked ? "♥" : "♡"}
              </span>

              {loading
                ? "Updating..."
                : liked
                ? "Unlike"
                : "Like this post"}
            </button>

            <p className="post-caption">
              <strong>Sarah Johnson</strong> Believe in
              creating beautiful moments every day. 💜
            </p>

            {/* Success / Error Message */}
            {message && (
              <div
                className={`feedback ${
                  message.includes("successfully")
                    ? "success"
                    : "error"
                }`}
              >
                {message.includes("successfully")
                  ? "✓"
                  : "!"}
                {" "}{message}
              </div>
            )}

          </div>
        </div>

        {/* Information */}
        <div className="info">
          <span className="info-icon">⚡</span>

          <div>
            <strong>Instant interaction</strong>

            <p>
              Your interface updates immediately
              without waiting for the server.
            </p>
          </div>
        </div>

      </main>

      <footer>
        Built with React · useState · Optimistic UI
      </footer>

    </div>
  );
}

export default App;
