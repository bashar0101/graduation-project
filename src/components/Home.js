import React, { useState, useEffect } from "react";
import axios from "axios";
// import { useLocation } from "react-router-dom";
import NutrientChart from "./NutrientChart";
import useMealRecommendations from "./useMealRecommendations";

function Home() {
  const userId = localStorage.getItem("user-id");
  const [loading, setLoading] = useState(true);
  const [nutrition, setNutrition] = useState(null);
  // const [recommendations, setRecommendations] = useState([]);
  const [likedMeals, setLikedMeals] = useState({}); // new state
  const [usedCalories, setUsedCalories] = useState(0);
  const [usedFat, setUsedFat] = useState(0);
  const [usedCarbs, setUsedCarbs] = useState(0);
  const [usedProtien, setUsedProtien] = useState(0);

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
    // here we will get the user data to use in the model
    const fetchData = async () => {
      try {
        const response = await axios.get(
          `http://localhost:8080/v1/backend/controller/usersInfo/${userId}`
        );

        const userData = response.data;
        // setUserInfo(userData);

        // console.log("User Data:", response.data);
        const payloadToPrediction = {
          age: userData.age,
          gender: userData.gender,
          weight: userData.weight,
          height: userData.height,
          activity_level: userData.activityLevel,
          goal: userData.goal,
        };

        const predictRes = await axios.post(
          "http://127.0.0.1:5000/predict",
          payloadToPrediction
        );

        setGoal(userData.goal);
        setNutrition(predictRes.data);
        console.log(nutrition);
      } catch (error) {
        console.error("Error fetching data:", error);
        // setError("Error fetching data");
      } finally {
        setLoading(false);
      }

      // const response = await axios.get(
      //   `http://localhost:8080/v1/backend/controller/likes/top-ingredients/${userId}`
      // );

      getTopIngredints(userId);
      // fetchRecommendations();
    };

    fetchData();
  }, []);

  // const parseRStyleArray = (str) => {
  //   try {
  //     return JSON.parse(
  //       str.replace(/^c\(/, "[").replace(/\)$/, "]").replace(/\"/g, '"') // optional if double quotes already used
  //     );
  //   } catch (e) {
  //     console.error("Failed to parse array:", e);
  //     return [];
  //   }
  // };

  const parseRStyleArray = (str) => {
    try {
      if (str === "character(0)") {
        return [];
      }

      if (str.startsWith('c("') && str.endsWith(")")) {
        // Convert R style c("a", "b", "c") to JSON ["a", "b", "c"]
        const jsonStr = str
          .replace(/^c\(/, "[")
          .replace(/\)$/, "]")
          .replace(/\"/g, '"');
        return JSON.parse(jsonStr);
      }

      // Handle simple string like "potatoes"
      if (typeof str === "string") {
        return [str.replace(/^"|"$/g, "")]; // remove surrounding quotes
      }

      return [];
    } catch (e) {
      console.error("Failed to parse array:", e);
      return [];
    }
  };

  const toggleLike = async (id) => {
    // const recipId = id;
    const meal = recommendations.find((m) => String(m.RecipeId) === String(id));
    // console.log(meal);
    // const meal = recommendations.find((m) => m.id === id);
    if (!meal) {
      console.error(`No meal found with RecipeId: ${id}`);
      return;
    }

    const likeRequest = {
      userId,
      recipeId: meal.RecipeId,
      recipeName: meal.Name,
      recipeCategory: meal.RecipeCategory,
      ingredients: parseRStyleArray(meal.RecipeIngredientParts),
    };
    console.log(likeRequest);
    try {
      if (likedMeals[id]) {
        // Already liked: UNLIKE
        await axios.post(
          "http://localhost:8080/v1/backend/controller/likes/unlike",
          {
            userId,
            recipeId: id,
          }
        );
        setLikedMeals((prev) => ({ ...prev, [id]: false }));
        // setUsedCalories((prev) => prev - meal.calories); // subtract meal calories
        // setUsedFat((prev) => prev - meal.fat); // subtract meal calories
        // setUsedCarbs((prev) => prev - meal.CarbohydrateContent); // subtract meal calories
        // setUsedProtien((prev) => prev - meal.protein); // subtract meal calories
      } else {
        // Not liked: LIKE
        await axios.post(
          "http://localhost:8080/v1/backend/controller/likes/like",
          likeRequest
        );
        setLikedMeals((prev) => ({ ...prev, [id]: true }));
        setUsedCalories((prev) => prev + meal.Calories); // add meal calories
        setUsedFat((prev) => prev + meal.FatContent); // subtract meal calories
        setUsedCarbs((prev) => prev + meal.CarbohydrateContent); // subtract meal calories
        setUsedProtien((prev) => prev + meal.ProteinContent); // subtract meal calories
      }
    } catch (error) {
      if (error.response) {
        console.error("Backend error:", error.response.data);
      } else {
        console.error("Error toggling like:", error.message);
      }
    }
  };

  const getTopIngredints = async (userId) => {
    const response = await axios.get(
      `http://localhost:8080/v1/backend/controller/likes/top-ingredients/${userId}`
    );
    // setTop10Ing(response.data);
    // console.log(top10Ing);
    return response.data;
  };

  if (loading) return <div>Loading...</div>;
  return (
    <div className="home-page">
      <div className="home-counters">
        <NutrientChart
          label="Calories"
          goal={nutrition.calories}
          used={usedCalories}
          color="#8884d8"
        />
        <NutrientChart
          label="Fat"
          goal={nutrition.fat}
          used={usedFat}
          color="#82ca9d"
        />
        <NutrientChart
          label="Carbs"
          goal={nutrition.carbs}
          used={usedCarbs}
          color="#ffc658"
        />
        <NutrientChart
          label="Protein"
          goal={nutrition.protein}
          used={usedProtien}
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

          <button
            className="home-recommend-btn"
            onClick={() => {
              fetchRecommendations();
              getTopIngredints(userId);
            }}
          >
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
                      <strong>Ingredient Parts:</strong>{" "}
                      {meal.RecipeIngredientParts}
                    </p>
                    <p>
                      <strong>Ingredient Quantities:</strong>{" "}
                      {meal.RecipeIngredientQuantities}
                    </p>
                    <p>
                      <strong>Calories:</strong> {Math.round(meal.Calories)}
                    </p>
                    <p>
                      <strong>Fat:</strong> {meal.FatContent.toFixed(2)} g
                    </p>
                    <p>
                      <strong>Carbs:</strong>{" "}
                      {meal.CarbohydrateContent.toFixed(2)}
                    </p>
                    <p>
                      <strong>Protein:</strong> {meal.ProteinContent.toFixed(2)}{" "}
                      g
                    </p>
                    <p>
                      <strong>Category:</strong> {meal.RecipeCategory}
                    </p>
                    <p>
                      <strong>Id:</strong> {meal.RecipeId}
                    </p>

                    <button
                      className={`like-button ${
                        likedMeals[meal.Name] ? "liked" : ""
                      }`}
                      onClick={() => toggleLike(meal.RecipeId)}
                    >
                      {likedMeals[meal.RecipeId] ? "❤️ Liked" : "🤍 Like"}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Home;
