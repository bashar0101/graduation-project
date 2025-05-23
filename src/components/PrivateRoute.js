// PrivateRoute.js
import { Navigate } from "react-router-dom";

function PrivateRoute({ children }) {
  const isAuthenticated = localStorage.getItem("token"); // Example: Check JWT or session

  return isAuthenticated ? children : <Navigate to="/login" />;
}

export default PrivateRoute;
