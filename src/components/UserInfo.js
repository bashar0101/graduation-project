// src/pages/UserInfoForm.jsx

import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function UserInfoForm() {
  const [formData, setFormData] = useState({
    age: "",
    goal: "",
    activityLevel: "",
    weight: "",
    height: "",
    gender: "",
  });

  const navigate = useNavigate(); // <-- Hook التوجيه

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const userId = localStorage.getItem("userId"); // جاي من صفحة التسجيل

    try {
      const response = await axios.post(
        "http://localhost:8080/v1/backend/controller/usersInfo",
        {
          ...formData,
          userId: userId,
        }
      );

      console.log("Saved successfully", response.data);
      alert("User info saved!");
      navigate("/signin");
    } catch (err) {
      console.error("Error saving user info", err);
      alert("Failed to save user info");
    }
  };
  return (
    <div className="signin-page">
      <div className="signup-container">
        <div className="signin-left">
          <h2 style={{ fontWeight: "bold" }}>Complete Your Profile</h2>
          <p style={{ fontWeight: "bold" }}>
            Please provide some details about your health goals.
          </p>
          <form onSubmit={handleSubmit} className="signin-form">
            <div className="form-group">
              <label>Age:</label>
              <input
                name="age"
                placeholder="Enter your age"
                type="number"
                step="1"
                value={formData.age}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label style={{ fontWeight: "bold" }}>Goal:</label>
              <select
                placeholder="Select goal"
                name="goal"
                value={formData.goal}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Select goal
                </option>
                <option value="maintain_weight">Maintain Weight</option>
                <option value="gain_muscle">Gain Muscle</option>
                <option value="lose_weight">Lose Weight</option>
              </select>
            </div>

            <div className="form-group">
              <label style={{ fontWeight: "bold" }}>Activity Level:</label>
              <select
                placeholder="Select activity level"
                name="activityLevel"
                value={formData.activityLevel}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Select goal
                </option>
                <option value="sedentary">Sedentary</option>
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="active">Active</option>
                <option value="very_active">Very Active</option>
              </select>
            </div>
            {/* <div className="form-group">
              <label style={{ fontWeight: "bold" }}>Goal:</label>
              <input
                type="text"
                name="goal"
                value={formData.goal}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label style={{ fontWeight: "bold" }}>Activity Level:</label>
              <input
                type="text"
                name="activityLevel"
                value={formData.activityLevel}
                onChange={handleChange}
                required
              />
            </div> */}

            <div className="form-group">
              <label style={{ fontWeight: "bold" }}>Weight (kg):</label>
              <input
                type="number"
                step="0.1"
                name="weight"
                value={formData.weight}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label style={{ fontWeight: "bold" }}>Height (cm):</label>
              <input
                type="number"
                step="0.1"
                name="height"
                value={formData.height}
                onChange={handleChange}
                required
              />
            </div>
            <label
              style={{
                display: "flex",
                marginBottom: "10px",
                fontFamily: "Roboto Condensed",
                fontWeight: "bold",
              }}
            >
              Gender:
            </label>
            <div style={{ display: "flex", marginBottom: "15px" }}>
              <label style={{ fontWeight: "bold" }}>
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  // checked={formData.gender === "male"}
                  onChange={handleChange}
                  required
                />
                Male
              </label>
              <label style={{ marginLeft: "20px", fontWeight: "bold" }}>
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  // checked={formData.gender === "female"}
                  onChange={handleChange}
                  required
                />
                Female
              </label>
            </div>

            <button type="submit" className="btn-login">
              Save Info
            </button>
          </form>
        </div>

        <div className="signup-right">
          <img src="/img.png" alt="Profile Info" className="signup-image" />
        </div>
      </div>
    </div>
  );
}

export default UserInfoForm;
