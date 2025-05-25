import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./stl.css";

const Signup = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  // const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  // Regular expression to validate email format (basic check)
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  const handleSignup = async (event) => {
    event.preventDefault();

    // Validate that fields are not empty
    if (!firstName || !lastName || !email || !password) {
      setMessage("All fields are required.");
      return;
    }

    // Validate email format
    if (!emailRegex.test(email)) {
      setMessage("Please enter a valid email address.");
      return;
    }

    // If validation passes, send the request to the backend
    try {
      const response = await axios
        .post("http://localhost:8080/v1/backend/controller/users/register", {
          firstName,
          lastName,
          email,
          password,
        })
        .then((res) => {
          const userId = res.data.id;
          localStorage.setItem("userId", userId);
          console.log("User ID:", userId);
          navigate("/userinfo"); // تابع للخطوة الثانية
        });
      setMessage(response.data); // Shows success message
      console.log(email);
      // navigate("/home", { state: { email } });
      navigate("/userInfo");
    } catch (error) {
      if (error.response && error.response.status === 409) {
        setMessage("Email is already registered.");
      } else {
        setMessage("Registration failed. Please try again.");
      }
    }
  };

  return (
    <div className="signin-page">
      <div className="signup-container">
        <div className="signin-left">
          <h2>Sign Up</h2>
          <form onSubmit={handleSignup} className="signin-form">
            <div className="form-group">
              <label>First Name:</label>
              <input
                placeholder="Enter first name"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Last Name:</label>
              <input
                placeholder="Enter last name"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Email:</label>
              <input
                placeholder="Enter your Email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Password:</label>
              <input
                placeholder="Create password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-login">
              Register
            </button>
          </form>
          {message && <p className="message">{message}</p>}
          <p className="signup-prompt">
            Already have an account? <a href="/signin">Sign in</a>
          </p>
        </div>
        <div className="signup-right">
          <img src="/img.png" alt="Dessert" className="signup-image" />
        </div>
      </div>
    </div>
  );
};

export default Signup;
