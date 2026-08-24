// src/config.js

// Detect if the app is being accessed locally or via the network IP
const isLocalhost = Boolean(
    window.location.hostname === 'localhost' ||
    window.location.hostname === '[::1]' ||
    window.location.hostname.match(/^127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/)
);

// Set the base API URL dynamically based on how the page is opened
const API_BASE_URL = isLocalhost 
    ? 'http://localhost/FootprintsSolutionsAPI' 
    : '/api';

export default API_BASE_URL;