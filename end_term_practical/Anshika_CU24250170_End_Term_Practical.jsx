import React, { useState } from "react";
function LikeButton() {
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(false);
  const handleLike = async () => {
    if (loading) return;
    const previousLiked = liked;
    const newLiked = !liked;
    setLiked(newLiked);
    setLoading(true);
    try {
      const response = await fetch("/api/like", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ liked: newLiked })
      });
      if (!response.ok) {
        throw new Error("API request failed");
      }
    } catch (error) {
            setLiked(previousLiked);
      alert("Failed to update like!");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <button onClick={handleLike} disabled={loading}>
        {liked ? "❤️ Liked" : "🤍 Like"}
      </button>
    </div>
  );
}
export default LikeButton;