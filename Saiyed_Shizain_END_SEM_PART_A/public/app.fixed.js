'use strict';

/**
 * FIXED renderer.
 *
 * Two changes relative to app.vulnerable.js:
 *   1. comments are posted to /api/comments/safe, which sanitizes before storing;
 *   2. comments are inserted with `textContent`, so markup is rendered as text.
 *      There is no `innerHTML` anywhere in this file.
 */

const list = document.getElementById('comment-list');
const form = document.getElementById('comment-form');
const input = document.getElementById('comment-body');
const status = document.getElementById('status');
const clearButton = document.getElementById('clear-comments');

async function loadComments() {
  const response = await fetch('/api/comments');
  const comments = await response.json();

  list.replaceChildren();

  for (const comment of comments) {
    const article = document.createElement('article');
    article.className = 'comment';

    const author = document.createElement('p');
    author.className = 'author';
    author.textContent = comment.author;

    const body = document.createElement('div');
    body.className = 'body';
    body.textContent = comment.body; // output encoding: stored markup renders as text

    article.append(author, body);
    list.append(article);
  }

  status.textContent = `${comments.length} comment(s) — sanitized on write, rendered with textContent, CSP enforced.`;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const body = input.value;
  if (!body.trim()) return;

  await fetch('/api/comments/safe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ author: 'User', body }),
  });

  input.value = '';
  await loadComments();
});

clearButton.addEventListener('click', async () => {
  await fetch('/api/comments', { method: 'DELETE' });
  await loadComments();
});

loadComments();
