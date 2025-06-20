import { useState } from "react";
import axios from "axios";

const useMealRecommendations = () => {
  const [likedIngredients, setLikedIngredients] = useState("");
  const [dislikedIngredients, setDislikedIngredients] = useState("");
  const [recipeCategory, setRecipeCategory] = useState("");
  const [calorieLimit, setCalorieLimit] = useState(200);
  const [fatLimit, setFatLimit] = useState(5);
  const [proteinLimit, setProteinLimit] = useState(30);
  const [carbLimit, setCarbLimit] = useState(100);
  const [goal, setGoal] = useState("gain muscle");
  const [recommendations, setRecommendations] = useState([]);

  const fetchRecommendations = async (likedMeals) => {
    const payload = {
      liked_ingredients: likedIngredients.split(",").map((item) => item.trim()),
      // liked_ingredients: likedIngredients.split(",").map((item) => item.trim()),
      // liked_ingredients: likedIngredients,
      disliked_ingredients: dislikedIngredients
        .split(",")
        .map((item) => item.trim()),
      recipe_category: recipeCategory,
      calorie_limit: parseFloat(calorieLimit),
      fat_limit: parseFloat(fatLimit),
      carb_limit: parseFloat(carbLimit),
      protein_limit: parseFloat(proteinLimit),
      goal: goal,
    };

    try {
      // console.log(recipeCategory)
      const res = await axios.post("http://127.0.0.1:5000/recommend", payload);
      const filteredData = res.data.filter(
        (meal) => !likedMeals || !(meal.RecipeId in likedMeals)
      );
      setRecommendations(filteredData);
    } catch (err) {
      console.error("Error fetching recommendations:", err);
    }
  };

  return {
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
  };
};

export default useMealRecommendations;
