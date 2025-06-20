import pandas as pd
import numpy as np
import ast
from sklearn.metrics.pairwise import cosine_similarity
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity





# this function is using cosin similirty to recommand the recips which take too much time 
def recommend_meals(
    df, 
    disliked_ingredients, 
    goal, 
    preferred_categories, 
    liked_ingredients,
    fat_limit=30, 
    calorie_limit=100, 
    tfidf_ing=None,
    tfidf_matrix_ing=None,
    tfidf_cat=None,
    tfidf_matrix_cat=None, 
    top_n=10
):
    """Recommend meals based on preferences and nutrition goals."""
    if preferred_categories is None:
        preferred_categories = []
    
    # Precompute lowercase disliked ingredients for efficiency
    disliked_set = set(d.lower() for d in disliked_ingredients)

    # TF-IDF for ingredients
    liked_str = " ".join(liked_ingredients)
    liked_vec = tfidf_ing.transform([liked_str])
    ingredient_sim = cosine_similarity(liked_vec, tfidf_matrix_ing).flatten()

    # Penalty for disliked ingredients (vectorized)
    penalty = df["ingredients_str"].str.lower().apply(
        lambda s: 0.5 if any(d in s for d in disliked_set) else 1.0
    ).values
    ingredient_sim *= penalty

    # TF-IDF for categories
    if preferred_categories:
        category_str = " ".join(preferred_categories)
        category_vec = tfidf_cat.transform([category_str])
        category_sim = cosine_similarity(category_vec, tfidf_matrix_cat).flatten()
    else:
        category_sim = np.ones(len(df))

    # calculate nutrition scores
    df["nutrition_score"] = calc_nutrition_vectorized(df, goal, calorie_limit, fat_limit)

    # Combine scores (weights can be tuned)
    df["final_score"] = (
        0.1 * ingredient_sim +
        0.8 * category_sim +
        0.1 * df["nutrition_score"]
    )
    
    top = df.nlargest(top_n, "final_score")
    
    # print(f"Top {top_n} recipes based on final score:")
    # print(top[["Name","final_score"]])
    
    return top[[
            "Name", "RecipeId", "RecipeCategory", "Calories", "FatContent", "ProteinContent" , "CarbohydrateContent" ,
            "RecipeIngredientParts","RecipeIngredientQuantities","Description", "Images",
            "nutrition_score", "final_score"
    ]].to_dict(orient="records")
    
def calc_nutrition_vectorized(df, goal, calorie_limit, fat_limit):
    protein = df["ProteinContent"].values
    calories = df["Calories"].values
    fat = df["FatContent"].values

    calorie_score = 1.0 - np.abs(calories - calorie_limit) / calorie_limit

    if goal.lower() == "gain muscle":
        protein_score = protein / 100.0
        fat_penalty = np.where(fat > fat_limit, 0, 1)
    elif goal.lower() == "lose weight":
        protein_score = protein / 150.0
        fat_penalty = np.where(fat < fat_limit, 1, 0)
    else:
        protein_score = np.full_like(protein, 0.5)
        fat_penalty = np.ones_like(fat)

    return protein_score + calorie_score + fat_penalty


def parse_ingredient_parts(x):
    """Parse ingredient parts from string to list."""
    if isinstance(x, str):
        if x.startswith('c('):
            try:
                x = x.replace('c(', '[', 1)
                x = x[:-1] + ']' if x.endswith(')') else x
                return ast.literal_eval(x)
            except Exception:
                return []
        return [x]
    return []

def prepare_data(path= "C:\\Users\\basha\\OneDrive\\Desktop\\mealrecommander\\samped_data_recipe_cleaned.csv"):
# def prepare_data(path= "C:\\Users\\basha\\OneDrive\\Desktop\\mealrecommander\\pre_procced_data_small.csv"):
# def prepare_data(path= "C:\\Users\\basha\\OneDrive\\Desktop\\mealrecommander\\pre_procced_data.csv"):
# def prepare_data(path= "C:\\Users\\basha\\.cache\\kagglehub\\datasets\\irkaal\\foodcom-recipes-and-reviews\\versions\\2\\recipes.csv"):
    """Load and preprocess recipes data."""
    recipes = pd.read_csv(path)
    # recipes = recipes.copy()
    recipes["ingredients_str"] = recipes["RecipeIngredientParts"].apply(
        lambda x: " ".join(parse_ingredient_parts(x)) if isinstance(x, str) else ""
    )
    return recipes

