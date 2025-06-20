import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function LikedRecipes() {
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const userId = localStorage.getItem("user-id");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(
          `http://localhost:8080/v1/backend/controller/likes/${userId}`
        );
        console.log(res.data);
        setRecipes(res.data); // Use res.data to get the actual data
        setLoading(false);
      } catch (err) {
        setError(err.message || "Error fetching data");
        setLoading(false);
      }
    };

    fetchData();
  }, [userId]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Error: {error}</p>;
  if (recipes.length === 0) return <p>No liked recipes yet.</p>;

  return (
    <div className="home-results">
      {/* <button className= "home-recommend-btn" onClick={() => navigate("/home")}>Back to Home</button> */}
      {recipes.map((meal) => (
        <div className="home-recommend-card" key={meal.recipId}>
          <div className="home-card-content">
            <img
              className="home-card-image"
              src={meal.imageUrl}
              alt={meal.recipeName}
            />
            <div className="home-card-details">
              <h3>{meal.recipeName}</h3>
              {/* You can add more fields if you want like description etc, if available */}
              <p>
                <strong>Id:</strong> {meal.recipId}
              </p>
              <p>
                <strong>Category:</strong> {meal.recipeCategory}
              </p>
              {/* Example additional fields */}
              {/* <p><strong>Name :</strong> {meal.recipeName}</p> */}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default LikedRecipes;
