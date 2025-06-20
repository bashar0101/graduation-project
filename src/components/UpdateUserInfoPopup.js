import React, { useState } from "react";
import axios from "axios";
import "./PopupModal.css"; // optional for nice styling

function UpdateUserInfoPopup({ onClose, setGoal, setNutrition }) {
//   const [nutrition, setNutrition] = useState({});
//   const [goal, setGoal] = useState("");
  const [formData, setFormData] = useState({
    age: "",
    goal: "",
    activityLevel: "",  
    weight: "",
    height: "",
    gender: "",
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const userId = localStorage.getItem("userId");

    try {
      const updateRes = await axios.put(
        "http://localhost:8080/v1/backend/controller/usersInfo/update",
        { ...formData, userId }
      );

      console.log("Updated successfully", updateRes.data);
      alert("User info updated!");

      // Recalculate nutrition prediction
      const predictionPayload = {
        age: formData.age,
        gender: formData.gender,
        weight: formData.weight,
        height: formData.height,
        activity_level: formData.activityLevel,
        goal: formData.goal,
      };

      const predictRes = await axios.post(
        "http://127.0.0.1:5000/predict",
        predictionPayload
      );

      // Update state in Home
      setGoal(formData.goal);
      setNutrition(predictRes.data);

      onClose(); // Close popup
    } catch (err) {
      console.error("Error updating user info", err);
      alert("Failed to update user info");
    }
  };

  return (
    <div className="popup-overlay">
      <div className="popup-content">
        <button className="close-btn" onClick={onClose}>
          X
        </button>
        <h2 style={{ fontWeight: "bold" }}>Update Your Info</h2>
        <form onSubmit={handleSubmit}>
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
            Update Info
          </button>
        </form>
      </div>
    </div>
  );
}

export default UpdateUserInfoPopup;
