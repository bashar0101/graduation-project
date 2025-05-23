// Importing necessary libraries
import React from "react";
import ReactDOM from "react-dom/client";
// import "./index.css"; // Optional: for global styles
import App from "./App"; // Main App component
// import reportWebVitals from "./reportWebVitals"; // Optional: for performance reporting

// Create root for rendering (React 18 syntax)
const root = ReactDOM.createRoot(document.getElementById("root"));

// Render the App component within the root
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Optional: measure app performance (e.g., report to an analytics endpoint)
// reportWebVitals();
