import React, { useEffect, useState } from 'react';

function Comments() {
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState('');

  const fetchComments = async () => {
    const res = await fetch('http://localhost:5000/comments');
    setComments(await res.json());
  };

  useEffect(() => {
    fetchComments();
  }, []);

  const addComment = async () => {
    await fetch('http://localhost:5000/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: 'User',
        body
      })
    });

    setBody('');
    fetchComments();
  };

  return (
    <div>
      <h2>Comment Section</h2>

      <input
        value={body}
        onChange={e => setBody(e.target.value)}
        placeholder="Write a comment"
      />

      <button onClick={addComment}>Post</button>

      {comments.map(c => (
        <p key={c._id}>
          <b>{c.author}: </b>
          {c.body}
        </p>
      ))}
    </div>
  );
}

export default Comments;
