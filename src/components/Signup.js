import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./stl.css";

const Signup = () => {
  const [firstname, setFirstName] = useState("");
  const [lastname, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  // Regular expression to validate email format (basic check)
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  const handleSignup = async (event) => {
    event.preventDefault();

    // Validate that fields are not empty
    if (!firstname || !lastname || !age || !email || !password) {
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
      const response = await axios.post(
        "http://localhost:8080/v1/backend/controller/users/register",
        {
          firstname,
          lastname,
          age,
          email,
          password,
        }
      );
      setMessage(response.data); // Shows success message
    } catch (error) {
      if (error.response && error.response.status === 409) {
        setMessage("Email is already registered.");
      } else {
        setMessage("Registration failed. Please try again.");
      }
    }
  };

  return (
    <div className="signup-container">
      <h2>Sign Up</h2>
      <form onSubmit={handleSignup}>
        <div>
          <label>First Name:</label>
          <input
            type="text"
            value={firstname}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Last Name:</label>
          <input
            type="text"
            value={lastname}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Age:</label>
          <input
            type="number"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Email:</label>
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Password:</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit">Register</button>
      </form>
      {message && <p>{message}</p>}
      <p>
        Already have an account?{" "}
        <button onClick={() => navigate("/signin")}>Sign In</button>
      </p>
    </div>
  );
};

export default Signup;
