import React, { useState, useEffect } from "react";
import axios from "axios";
import NutrientChart from "./NutrientChart";
import useMealRecommendations from "./useMealRecommendations";
import UpdateUserInfoPopup from "../components/UpdateUserInfoPopup";
import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();
  const userId = localStorage.getItem("user-id");
  const [loading, setLoading] = useState(true);
  const [nutrition, setNutrition] = useState(null);
  const [likedMeals, setLikedMeals] = useState({});
  const [usedCalories, setUsedCalories] = useState(0);
  const [usedFat, setUsedFat] = useState(0);
  const [usedCarbs, setUsedCarbs] = useState(0);
  const [usedProtien, setUsedProtien] = useState(0);
  const [topIngredients, setTopIngredients] = useState([]);
  const [topRecipeCategories, setTopRecipeCategories] = useState([]);
  const [doneMeals, setDoneMeals] = useState([]);
  const [showPopup, setShowPopup] = useState(false);
  const [showLikedRecipe, setShowLikedRecipe] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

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
    proteinLimit,
    setProteinLimit,
    carbLimit,
    setCarbLimit,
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

        const likes = await axios.get(
          `http://localhost:8080/v1/backend/controller/likes/${userId}`
        );
        const likedRecipeIds = likes.data.map((recipe) => recipe.recipId);
        // console.log("Liked Recipe IDs:", likedRecipeIds);

        if (likedRecipeIds.length > 0) {
          const suggestions = await axios.post(
            "http://127.0.0.1:5000/recommendR",
            { liked_recipes: likedRecipeIds },
            { headers: { "Content-Type": "application/json" } }
          );
          setSuggestions(suggestions.data);
        } else {
          // مثلا: تفرغ الاقتراحات أو تعرض رسالة
          setSuggestions([]);
          console.log(
            "No liked recipes found, skipping recommendations request."
          );
        }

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
        // console.log(nutrition);
      } catch (error) {
        console.error("Error fetching data:", error);
        // setError("Error fetching data");
      } finally {
        setLoading(false);
      }

      // in this code we will get the recommendations based in the user liked ingredients
      // const fetchTopIngredients = async () => {
      //   try {
      //     const topIngredients = await getTopIngredints(userId);
      //     const ingredientNames = topIngredients.map((item) => item.ingredient);
      //     const likedString = ingredientNames.join(", ");
      //     setLikedIngredients(likedString);
      //     console.log("Liked Ingredients:", likedIngredients);
      //   } catch (error) {
      //     console.error("Error fetching top ingredients:", error);
      //   }
      // };

      getTopRecipeCategories(userId);
    };

    fetchData();
  }, [likedIngredients]);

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

  const fetchLikedRecipes = async () => {
    try {
      const res = await axios.get(
        `http://localhost:8080/v1/backend/controller/likes/${userId}`
      );
      const likedRecipes = res.data; // e.g., [1, 2, 3] or list of RecipeIds

      // setLikedMeals(likedRecipes);
      console.log(likedRecipes);
      return likedRecipes;
    } catch (err) {
      console.error("Error fetching liked recipes:", err);
    }
  };

  // const toggleDone = async (id) => {
  //   const meal = recommendations.find((m) => String(m.RecipeId) === String(id));
  //   if (!meal) {
  //     console.error(`No meal found with RecipeId: ${id}`);
  //     return;
  //   }
  //   setLikedMeals((prev) => ({ ...prev, [id]: true }));

  // };

  const toggleDone1 = (id) => {
    if (doneMeals[id]) return;
    const meal = suggestions.find((m) => String(m.RecipeId) === String(id));
    setDoneMeals((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
    setUsedCalories((prev) => prev + meal.Calories); // add meal calories
    setUsedFat((prev) => prev + meal.FatContent); // subtract meal calories
    setUsedCarbs((prev) => prev + meal.CarbohydrateContent); // subtract meal calories
    setUsedProtien((prev) => prev + meal.ProteinContent); // subtract meal calories
  };

  const toggleLike1 = async (id) => {
    // const recipId = id;
    const meal = suggestions.find((m) => String(m.RecipeId) === String(id));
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
      imageUrl: extractImageUrls(meal.Images)[0],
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
      } else {
        await axios.post(
          "http://localhost:8080/v1/backend/controller/likes/like",
          likeRequest
        );
        setLikedMeals((prev) => ({ ...prev, [id]: true }));
      }
    } catch (error) {
      if (error.response) {
        console.error("Backend error:", error.response.data);
      } else {
        console.error("Error toggling like:", error.message);
      }
    }
  };

  ////

  const toggleDone = (id) => {
    if (doneMeals[id]) return;
    const meal = recommendations.find((m) => String(m.RecipeId) === String(id));
    setDoneMeals((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
    setUsedCalories((prev) => prev + meal.Calories); // add meal calories
    setUsedFat((prev) => prev + meal.FatContent); // subtract meal calories
    setUsedCarbs((prev) => prev + meal.CarbohydrateContent); // subtract meal calories
    setUsedProtien((prev) => prev + meal.ProteinContent); // subtract meal calories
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
      imageUrl: extractImageUrls(meal.Images)[0],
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
      } else {
        await axios.post(
          "http://localhost:8080/v1/backend/controller/likes/like",
          likeRequest
        );
        setLikedMeals((prev) => ({ ...prev, [id]: true }));
      }
    } catch (error) {
      if (error.response) {
        console.error("Backend error:", error.response.data);
      } else {
        console.error("Error toggling like:", error.message);
      }
    }
  };

  const getTopRecipeCategories = async (userId) => {
    try {
      const response = await axios.get(
        `http://localhost:8080/v1/backend/controller/likes/top-categories/${userId}`
      );
      setTopRecipeCategories(response.data);
      // console.log("Top Categories Response:", response.data);
      return response.data; // This should be an array of strings like ["Dessert", "Breakfast", ...]
    } catch (error) {
      console.error("Error fetching top categories:", error);
      return [];
    }
  };

  const getTopIngredints = async (userId) => {
    const response = await axios.get(
      `http://localhost:8080/v1/backend/controller/likes/top-ingredients/${userId}`
    );
    return response.data;
  };

  if (loading) return <div>Loading...</div>;
  return (
    <div className="home-page">
      <nav className="navbar">
        <div className="nav-logo">MyApp</div>
        <ul className="nav-links">
          <li>
            <button
              className="nav-update-btn"
              onClick={() => setShowPopup(true)}
            >
              Update My Info
            </button>
          </li>
          <li>
            {/* <button
              className="nav-update-btn"
              onClick={() => navigate("/liked-recipes")}
            >
              Liked Recipes
            </button> */}
            <button
              className="nav-update-btn"
              onClick={() => window.open("/liked-recipes", "_blank")}
            >
              Liked Recipes
            </button>
          </li>
        </ul>
      </nav>
      <div className="home-counters">
        <div className="tooltip-container">
          <span className="tooltip-icon">!</span>
          <span className="tooltip-text">
            These are the needs if you want to gain or lose half a kilo each
            week.
            <br />
            Her hafta yarım kilo almak veya vermek istiyorsanız ihtiyaçlarınız
            şunlardır.
          </span>
        </div>
        {showPopup && (
          <UpdateUserInfoPopup
            setGoal={setGoal}
            setNutrition={setNutrition}
            onClose={() => setShowPopup(false)}
          />
        )}
        <NutrientChart
          label="Calories"
          goal={nutrition.calories}
          used={usedCalories}
          usedColor="#0088FE"
        />
        <NutrientChart
          label="Fat"
          goal={nutrition.fat}
          used={usedFat}
          usedColor="#82ca9d"
        />
        <NutrientChart
          label="Carbs"
          goal={nutrition.carbs}
          used={usedCarbs}
          usedColor="#ffc658"
        />
        <NutrientChart
          label="Protein"
          goal={nutrition.protein}
          used={usedProtien}
          usedColor="#ff7f50"
        />
      </div>
      <h2 className="home-subtitle">Recommended Meals</h2>
      <div className="home-recommendation-section">
        <div className="home-results">
          {suggestions.length === 0 ? (
            <p className="home-no-recommend">No recommendations yet.</p>
          ) : (
            suggestions.map((meal, index) => (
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
                      onClick={() => toggleLike1(meal.RecipeId)}
                    >
                      {likedMeals[meal.RecipeId] ? "❤️ Liked" : "🤍 Like"}
                    </button>
                    <button
                      className={`like-button ${
                        doneMeals[meal.RecipeId] ? "done" : ""
                      }`}
                      onClick={() => toggleDone1(meal.RecipeId)}
                    >
                      {doneMeals[meal.RecipeId] ? "✅ Done" : "☐ Mark as Done"}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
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
              list="recipe-categories"
              value={recipeCategory}
              onChange={(e) => setRecipeCategory(e.target.value)}
            />

            <datalist id="recipe-categories">
              {[
                "Chicken Breast",
                "Beverages",
                "Vegetable",
                "Pie",
                "Chicken",
                "Dessert",
                "Sauces",
                "< 60 Mins",
                "Breakfast",
                "Breads",
                "Bar Cookie",
                "Low Protein",
                "Potato",
                "Cheese",
                "Meat",
                "Lunch/Snacks",
                "< 30 Mins",
                "Quick Breads",
                "One Dish Meal",
              ].map((category, index) => (
                <option key={index} value={category} />
              ))}
            </datalist>
            {/* <input
              type="text"
              value={recipeCategory}
              onChange={(e) => setRecipeCategory(e.target.value)}
            /> */}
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
          <div className="home-form-group">
            <label>Protein Limit:</label>
            <input
              type="number"
              value={proteinLimit}
              onChange={(e) => setProteinLimit(e.target.value)}
            />
          </div>
          <div className="home-form-group">
            <label>Carbs Limit:</label>
            <input
              type="number"
              value={carbLimit}
              onChange={(e) => setCarbLimit(e.target.value)}
            />
          </div>

          <button
            className="home-recommend-btn"
            // onClick={() => {
            //   const likedss = fetchLikedRecipes();
            onClick={async () => {
              const likedArray = await fetchLikedRecipes(); // 🔁 returns array
              // Convert to object: { [recipId]: true }
              const likedMap = {};
              likedArray.forEach((meal) => {
                likedMap[meal.recipId] = true;
              });
              fetchRecommendations(likedMap);
              // getTopIngredints(userId);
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
                    <button
                      className={`like-button ${
                        doneMeals[meal.RecipeId] ? "done" : ""
                      }`}
                      onClick={() => toggleDone(meal.RecipeId)}
                    >
                      {doneMeals[meal.RecipeId] ? "✅ Done" : "☐ Mark as Done"}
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
