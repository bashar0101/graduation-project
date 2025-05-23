import React, { useState, useEffect } from "react";
import axios from "axios";
// import { useLocation } from "react-router-dom";
import NutrientChart from "./NutrientChart";
import useMealRecommendations from "./useMealRecommendations";

function Home() {
  const userId = localStorage.getItem("userId");
  const [loading, setLoading] = useState(true);
  const [nutrition, setNutrition] = useState(null);
  const [error, setError] = useState(null);
  // const [recommendations, setRecommendations] = useState([]);
  const {
    likedIngredients,
    setLikedIngredients,
    dislikedIngredients,
    setDislikedIngredients,
    recipeCategory,
    setRecipeCategory,
    calorieLimit,
    setCalorieLimit,
    fatLimit,
    setFatLimit,
    goal,
    setGoal,
    recommendations,
    fetchRecommendations,
  } = useMealRecommendations();

  const extractImageUrls = (imageString) => {
    const regex = /"(https?:\/\/[^"]+)"/g;
    const matches = [];
    let match;
    while ((match = regex.exec(imageString)) !== null) {
      matches.push(match[1]);
    }
    return matches;
  };

  const placeholderImage = "/404.jpg";
  // "/notFoundImg.png";

  useEffect(() => {
    // if (!email) return;

    const fetchData = async () => {
      try {
        const response = await axios.get(
          `http://localhost:8080/v1/backend/controller/usersInfo/${userId}`
        );

        const userData = response.data;
        // setUserInfo(userData);

        console.log("User Data:", response.data);
        const payloadToPrediction = {
          age: userData.age,
          gender: userData.gender,
          weight: userData.weight,
          height: userData.height,
          activity_level: userData.activityLevel,
          goal: userData.goal,
        };
        console.log(payloadToPrediction);

        const predictRes = await axios.post(
          "http://127.0.0.1:5000/predict",
          payloadToPrediction
        );

        setGoal(userData.goal);
        setNutrition(predictRes.data);
      } catch (error) {
        console.error("Error fetching data:", error);
        setError("Error fetching data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, recommendations, error]);

  if (loading) return <div>Loading...</div>;
  return (
    <div className="home-page">
      <div className="home-counters">
        <NutrientChart
          label="Calories"
          goal={nutrition.calories}
          color="#8884d8"
        />
        <NutrientChart label="Fat" goal={nutrition.fat} color="#82ca9d" />
        <NutrientChart label="Carbs" goal={nutrition.carbs} color="#ffc658" />
        <NutrientChart
          label="Protein"
          goal={nutrition.protein}
          color="#ff7f50"
        />
      </div>

      <div className="home-recommendation-section">
        <h1 className="home-title">Meal Recommendation System</h1>

        <div className="home-form">
          <div className="home-form-group">
            <label>Liked Ingredients:</label>
            <input
              type="text"
              value={likedIngredients}
              onChange={(e) => setLikedIngredients(e.target.value)}
            />
          </div>

          <div className="home-form-group">
            <label>Disliked Ingredients:</label>
            <input
              type="text"
              value={dislikedIngredients}
              onChange={(e) => setDislikedIngredients(e.target.value)}
            />
          </div>

          <div className="home-form-group">
            <label>Recipe Category:</label>
            <input
              type="text"
              value={recipeCategory}
              onChange={(e) => setRecipeCategory(e.target.value)}
            />
          </div>

          <div className="home-form-group">
            <label>Calorie Limit:</label>
            <input
              type="number"
              value={calorieLimit}
              onChange={(e) => setCalorieLimit(e.target.value)}
            />
          </div>

          <div className="home-form-group">
            <label>Fat Limit:</label>
            <input
              type="number"
              value={fatLimit}
              onChange={(e) => setFatLimit(e.target.value)}
            />
          </div>

          <button className="home-recommend-btn" onClick={fetchRecommendations}>
            Recommend
          </button>
        </div>

        <h2 className="home-subtitle">Recommended Meals</h2>
        <div className="home-results">
          {recommendations.length === 0 ? (
            <p className="home-no-recommend">No recommendations yet.</p>
          ) : (
            recommendations.map((meal, index) => (
              <div className="home-recommend-card" key={index}>
                <div className="home-card-content">
                  <img
                    className="home-card-image"
                    src={
                      extractImageUrls(meal.Images).length > 0
                        ? extractImageUrls(meal.Images)[0]
                        : placeholderImage
                    }
                    alt={meal.Name}
                  />
                  <div className="home-card-details">
                    <h3>{meal.Name}</h3>
                    <p>{meal.Description}</p>
                    <p>
                      <strong>Calories:</strong> {Math.round(meal.Calories)}
                    </p>
                    <p>
                      <strong>Fat:</strong> {meal.FatContent.toFixed(2)} g
                    </p>
                    <p>
                      <strong>Carbs:</strong>{" "}
                      {meal.CarbohydrateContent.toFixed(2)} g
                    </p>
                    <p>
                      <strong>Protein:</strong> {meal.ProteinContent.toFixed(2)}{" "}
                      g
                    </p>
                    <p>
                      <strong>Category:</strong> {meal.RecipeCategory}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
  // return (
  //   <div>
  //     <div className="counters-container">
  //       <NutrientChart
  //         label="Calories"
  //         goal={nutrition.calories}
  //         /* goal={4000} */ color="#8884d8"
  //       />
  //       <NutrientChart
  //         label="Fat"
  //         goal={nutrition.fat}
  //         /* goal={100} */ color="#82ca9d"
  //       />
  //       <NutrientChart
  //         label="Carbs"
  //         goal={nutrition.carbs}
  //         /* goal={300} */ color="#ffc658"
  //       />
  //       <NutrientChart
  //         label="Protein"
  //         goal={nutrition.protein}
  //         /* goal={150} */ color="#ff7f50"
  //       />
  //     </div>

  //     {/* this section for recomandation */}
  //     <h1>Meal Recommendation System</h1>

  //     <label>Liked Ingredients:</label>
  //     <input
  //       type="text"
  //       value={likedIngredients}
  //       onChange={(e) => setLikedIngredients(e.target.value)}
  //     />

  //     <label>Disliked Ingredients:</label>
  //     <input
  //       type="text"
  //       value={dislikedIngredients}
  //       onChange={(e) => setDislikedIngredients(e.target.value)}
  //     />

  //     <label>Recipe Category:</label>
  //     <input
  //       type="text"
  //       value={recipeCategory}
  //       onChange={(e) => setRecipeCategory(e.target.value)}
  //     />

  //     <label>Calorie Limit:</label>
  //     <input
  //       type="number"
  //       value={calorieLimit}
  //       onChange={(e) => setCalorieLimit(e.target.value)}
  //     />

  //     <label>Fat Limit:</label>
  //     <input
  //       type="number"
  //       value={fatLimit}
  //       onChange={(e) => setFatLimit(e.target.value)}
  //     />

  //     {/* <label>Goal:</label>
  //     <input
  //       type="text"
  //       value={goal}
  //       onChange={(e) => setGoal(e.target.value)}
  //     /> */}

  //     <button onClick={fetchRecommendations}>Recommend</button>

  //     <h2>Recommended Meals</h2>
  //     {recommendations.length === 0 ? (
  //       <p>No recommendations yet.</p>
  //     ) : (
  //       recommendations.map((meal, index) => (
  //         <div
  //           key={index}
  //           style={{
  //             border: "1px solid #ccc",
  //             margin: "10px",
  //             padding: "10px",
  //           }}
  //         >
  //           <h3>{meal.Name}</h3>
  //           <p>{meal.Description}</p>
  //           <p>
  //             <strong>Calories:</strong> {Math.round(meal.Calories)}
  //           </p>
  //           <p>
  //             <strong>Fat:</strong> {Math.round(meal.FatContent,2)} g
  //           </p>
  //           <p>
  //             <strong>Carbs:</strong> {Math.round(meal.CarbohydrateContent,2)} g
  //           </p>
  //           <p>
  //             <strong>Protein:</strong> {Math.round(meal.ProteinContent,2)} g
  //           </p>
  //           <p>
  //             <strong>Category:</strong> {Math.round(meal.RecipeCategory,2)}
  //           </p>
  //         </div>
  //       ))
  //     )}
  //   </div>
  // );
}

export default Home;
