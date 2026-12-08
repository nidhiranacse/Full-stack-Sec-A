// server.js
const express = require('express');
const app = express();

// Valid route
app.get('/', (req, res) => {
  res.send('Welcome to Home Page');
});

// Wildcard route to catch all undefined routes and return 404 status
app.use((req, res) => {
  res.status(404).send('<h1>Error 404: Not Found</h1>');
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});