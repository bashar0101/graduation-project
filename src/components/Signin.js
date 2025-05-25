import React, { useState } from "react";
import axios from "axios";
import "./stl.css";
import { useNavigate } from "react-router-dom"; // Import useNavigate

const Signin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate(); // Initialize useNavigate

  const handleSignin = async (event) => {
    event.preventDefault();
    try {
      const response = await axios
        .post("http://localhost:8080/v1/backend/controller/users/login", {
          email,
          password,
        })
        .then((res) => {
          const userId = res.data;
          localStorage.setItem("user-id", userId);
          console.log("User ID:", userId);
          // navigate("/userinfo"); // تابع للخطوة الثانية
          setMessage("Login successful!");
          navigate("/home");
        });
    } catch (error) {
      if (error.response) {
        setMessage(" Login failed. Please check your information.");
      }
    }
  };

  return (
    <div className="signin-page">
      <div className="signin-container">
        <div className="signin-left">
          <h2>Welcome back!</h2>
          <p>Enter your credentials to access your account</p>
          <form onSubmit={handleSignin} className="signin-form">
            <div className="form-group">
              <label>Email address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {/* <a href="/forgot-password" className="forgot-password">
                Forgot password?
              </a> */}
            </div>
            {/* <div className="form-remember">
              <input type="checkbox" id="remember" />
              <label htmlFor="remember">Remember for 30 days</label>
            </div> */}
            <button type="submit" className="btn-login">
              Login
            </button>
          </form>
          {message && <p className="message">{message}</p>}
          <div className="signin-divider">Or</div>
          <div className="signin-social">
            <button className="btn-google">Sign in with Google</button>
            <button className="btn-apple">Sign in with Apple</button>
          </div>
          <p className="signup-prompt">
            Don’t have an account? <a href="/signup">Sign up</a>
          </p>
        </div>
        <div className="signin-right">
          <img src="/img.png" alt="Dessert" className="signin-image" />
        </div>
      </div>
    </div>
  );
};

export default Signin;
