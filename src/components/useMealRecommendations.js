import { useState } from "react";
import axios from "axios";

const useMealRecommendations = () => {
  const [likedIngredients, setLikedIngredients] = useState("");
  const [dislikedIngredients, setDislikedIngredients] = useState("");
  const [recipeCategory, setRecipeCategory] = useState("");
  const [calorieLimit, setCalorieLimit] = useState(600);
  const [fatLimit, setFatLimit] = useState(5);
  const [goal, setGoal] = useState("gain muscle");
  const [recommendations, setRecommendations] = useState([]);

  const fetchRecommendations = async () => {
    const payload = {
      liked_ingredients: likedIngredients.split(",").map((item) => item.trim()),
      liked_ingredients: likedIngredients,
      disliked_ingredients: dislikedIngredients.split(",").map((item) => item.trim()),
      recipe_category: recipeCategory ? [recipeCategory] : [],
      calorie_limit: parseFloat(calorieLimit),
      fat_limit: parseFloat(fatLimit),
      goal: goal,
    };

    try {
      const res = await axios.post("http://127.0.0.1:5000/recommend2", payload);
      setRecommendations(res.data);
    } catch (err) {
      console.error("Error fetching recommendations:", err);
    }
  };

  return {
    likedIngredients, setLikedIngredients,
    dislikedIngredients, setDislikedIngredients,
    recipeCategory, setRecipeCategory,
    calorieLimit, setCalorieLimit,
    fatLimit, setFatLimit,
    goal, setGoal,
    recommendations,
    fetchRecommendations
  };
};

export default useMealRecommendations;
