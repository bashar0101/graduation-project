import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Signup from "./components/Signup";
import Signin from "./components/Signin";
import Home from "./components/Home";
import UserInfo from "./components/UserInfo";
import LikedRecipes from "./components/LikedRecipes"; // new component

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/UserInfo" element={<UserInfo />} />
        <Route path="/signin" element={<Signin />} />
        <Route path="/home" element={<Home />} />
        <Route path="/liked-recipes" element={<LikedRecipes />} />
      </Routes>
    </Router>
  );
}

export default App;
