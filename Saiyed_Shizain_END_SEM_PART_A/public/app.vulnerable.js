'use strict';

/**
 * VULNERABLE renderer.
 *
 * Line 30 is the bug: `innerHTML` parses the stored comment as markup, so any
 * element or event handler a commenter wrote becomes part of this page.
 * Author is escaped, body is not — which is exactly how this mistake looks in
 * real code reviews.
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
    author.textContent = comment.author; // encoded

    const body = document.createElement('div');
    body.className = 'body';
    body.innerHTML = comment.body; // <-- THE VULNERABILITY: not encoded

    article.append(author, body);
    list.append(article);
  }

  status.textContent = `${comments.length} comment(s) — rendered with innerHTML, no CSP.`;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const body = input.value;
  if (!body.trim()) return;

  await fetch('/api/comments', {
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
