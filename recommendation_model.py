import pandas as pd
import numpy as np
import ast
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import MinMaxScaler, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor

from model_utils import prepare_data
# from model_utils import prepare_data
# recipes_df = prepare_data()

def preprocess_recipes(recipes_df):
    recipes_df = recipes_df.copy()
    recipes_df['Keywords'] = recipes_df['Keywords'].fillna("")
    recipes_df['RecipeCategory'] = recipes_df['RecipeCategory'].fillna("")
    recipes_df['RecipeIngredientParts'] = recipes_df['RecipeIngredientParts'].fillna("")
    recipes_df['RecipeIngredientParts'] = recipes_df['RecipeIngredientParts'].apply(
        lambda x: " ".join(x) if isinstance(x, list) else str(x)
    )

    # TF-IDF vectorization
    keyword_vectorizer = TfidfVectorizer()
    category_vectorizer = TfidfVectorizer()
    ingredient_vectorizer = TfidfVectorizer()

    keyword_matrix = keyword_vectorizer.fit_transform(recipes_df['Keywords'])
    category_matrix = category_vectorizer.fit_transform(recipes_df['RecipeCategory'])
    ingredient_matrix = ingredient_vectorizer.fit_transform(recipes_df['RecipeIngredientParts'])

    # Nutrition normalization
    nutrition_cols = ['Calories', 'FatContent', 'ProteinContent', 'CarbohydrateContent']
    for col in nutrition_cols:
        recipes_df[col] = pd.to_numeric(recipes_df[col], errors='coerce').fillna(0)

    scaler = MinMaxScaler()
    nutrition_matrix = scaler.fit_transform(recipes_df[nutrition_cols])

    # Combine all features
    full_feature_matrix = np.hstack([
        keyword_matrix.toarray(),
        category_matrix.toarray(),
        ingredient_matrix.toarray(),
        nutrition_matrix
    ])

    return recipes_df.reset_index(drop=True), full_feature_matrix


def recommend_recipes_fast(user_likes, recipes_df, full_feature_matrix, top_n=30):
    liked_indices = recipes_df[recipes_df['RecipeId'].isin(user_likes)].index
    if len(liked_indices) == 0:
        return []  # Return nothing if user hasn't liked anything yet

    liked_vectors = full_feature_matrix[liked_indices]
    # print("liked_vectors shape:", liked_vectors.shape)
    # print("liked_vectors :", liked_vectors)
    similarity_scores = cosine_similarity(liked_vectors, full_feature_matrix)
    mean_similarity = similarity_scores.mean(axis=0)

    recipes_df['similarity'] = mean_similarity

    top_recipes = recipes_df[~recipes_df['RecipeId'].isin(user_likes)]
    top_recipes = top_recipes.sort_values(by='similarity', ascending=False).head(top_n)
    # print("top_recipes shape:", top_recipes["similarity"])
    # Shuffle for variety
    top_recipes = top_recipes.sample(frac=1).reset_index(drop=True)

    return top_recipes[[ "similarity",
        "Name", "RecipeId", "RecipeCategory", "Calories", "FatContent",
        "ProteinContent", "CarbohydrateContent", "RecipeIngredientParts",
        "RecipeIngredientQuantities", "Description", "Images"
    ]].to_dict(orient="records")




# def recommend_recipes(user_likes, recipes_df, top_n=30):
#     # Step 1: تعبئة القيم الناقصة
#     recipes_df = recipes_df.copy()
#     recipes_df['Keywords'] = recipes_df['Keywords'].fillna("")
#     recipes_df['RecipeCategory'] = recipes_df['RecipeCategory'].fillna("")
#     recipes_df['RecipeIngredientParts'] = recipes_df['RecipeIngredientParts'].fillna("")

#     # ⚠️ تأكد أن الأعمدة هي نصوص (مطلوب لـ TF-IDF)
#     recipes_df['RecipeIngredientParts'] = recipes_df['RecipeIngredientParts'].apply(
#         lambda x: " ".join(x) if isinstance(x, list) else str(x)
#     )

#     # Step 2: معالجة النصوص (TF-IDF)
#     keyword_vectorizer = TfidfVectorizer()
#     category_vectorizer = TfidfVectorizer()
#     ingredient_vectorizer = TfidfVectorizer()

#     keyword_matrix = keyword_vectorizer.fit_transform(recipes_df['Keywords'])
#     category_matrix = category_vectorizer.fit_transform(recipes_df['RecipeCategory'])
#     ingredient_matrix = ingredient_vectorizer.fit_transform(recipes_df['RecipeIngredientParts'])

#     # Step 3: معالجة القيم الغذائية (تطبيع)
#     nutrition_cols = ['Calories', 'FatContent', 'ProteinContent', 'CarbohydrateContent']
#     for col in nutrition_cols:
#         recipes_df[col] = pd.to_numeric(recipes_df[col], errors='coerce').fillna(0)

#     scaler = MinMaxScaler()
#     nutrition_matrix = scaler.fit_transform(recipes_df[nutrition_cols])

#     # Step 4: دمج الميزات كلها في مصفوفة واحدة
#     full_feature_matrix = np.hstack([
#         keyword_matrix.toarray(),
#         category_matrix.toarray(),
#         ingredient_matrix.toarray(),
#         nutrition_matrix
#     ])

#     # Step 5: تحديد وصفات المستخدم المحببة
#     liked_indices = recipes_df[recipes_df['RecipeId'].isin(user_likes)].index
#     liked_vectors = full_feature_matrix[liked_indices]

#     # Step 6: حساب متوسط التشابه
#     similarity_scores = cosine_similarity(liked_vectors, full_feature_matrix)
#     mean_similarity = similarity_scores.mean(axis=0)

#     recipes_df['similarity'] = mean_similarity

#     # Step 7: إرجاع أفضل الوصفات
#     top_recipes = recipes_df[~recipes_df['RecipeId'].isin(user_likes)]
#     top_recipes = top_recipes.sort_values(by='similarity', ascending=False).head(top_n)

#     top_recipes = top_recipes.sample(frac=1).reset_index(drop=True)
    
#     return top_recipes[[ "similarity",
#         "Name", "RecipeId", "RecipeCategory", "Calories", "FatContent",
#         "ProteinContent", "CarbohydrateContent", "RecipeIngredientParts",
#         "RecipeIngredientQuantities", "Description", "Images"
#     ]].to_dict(orient="records")




def calculate_score(row, liked_set, disliked_set, targets, weights):
    ingredients = row["ingredients_str"].lower()
    ing_score = sum(word in ingredients for word in liked_set) - sum(word in ingredients for word in disliked_set)

    cal_score = -abs(row["Calories"] - targets["Calories"])
    fat_score = -abs(row["FatContent"] - targets["FatContent"])
    protein_score = -abs(row["ProteinContent"] - targets["ProteinContent"])
    carb_score = -abs(row["CarbohydrateContent"] - targets["CarbohydrateContent"])

    return (
        weights["ingredients"] * ing_score +
        weights["calories"] * cal_score +
        weights["fat"] * fat_score +
        weights["protein"] * protein_score +
        weights["carbs"] * carb_score
    )

def create_training_data(df, liked_ingredients, disliked_ingredients, targets, weights):
    liked_set = set(map(str.lower, liked_ingredients))
    disliked_set = set(map(str.lower, disliked_ingredients))

    df["relevance_score"] = df.apply(
        lambda row: calculate_score(row, liked_set, disliked_set, targets, weights),
        axis=1
    )
    return df

def vectorize_features(df):
    tfidf_ing = TfidfVectorizer(max_features=200)
    tfidf_cat = TfidfVectorizer()

    X_ing = tfidf_ing.fit_transform(df["ingredients_str"]).toarray()
    X_cat = tfidf_cat.fit_transform(df["RecipeCategory"]).toarray()

    nutrition_cols = ["Calories", "FatContent", "ProteinContent", "CarbohydrateContent"]
    nutrition = StandardScaler().fit_transform(df[nutrition_cols].fillna(0).values)

    X = np.hstack([X_ing, X_cat, nutrition])
    y = df["relevance_score"].values

    return X, y, tfidf_ing, tfidf_cat


## this is used here we used 
def recommend_new(
    liked_ingredients,
    disliked_ingredients,
    preferred_categories,
    calorie_limit,
    protein_limit,
    carb_limit,
    fat_limit,
    df,
    top_n=30
):
    if isinstance(preferred_categories, str):
        preferred_categories = [preferred_categories]
    if preferred_categories:
        df = df[df["RecipeCategory"].isin(preferred_categories)]

    targets = {
        "Calories": calorie_limit,
        "FatContent": fat_limit,
        "ProteinContent": protein_limit,
        "CarbohydrateContent": carb_limit
    }
    weights = {
        "ingredients": 0.4,
        "calories": 0.15,
        "fat": 0.15,
        "protein": 0.15,
        "carbs": 0.15
    }

    user_df = create_training_data(df, liked_ingredients, disliked_ingredients, targets, weights)
    X, y, tfidf_ing, tfidf_cat = vectorize_features(user_df)

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)
    model = RandomForestRegressor().fit(X_train, y_train)

    # Apply same transforms to all rows for prediction
    X_ing = tfidf_ing.transform(user_df["ingredients_str"]).toarray()
    X_cat = tfidf_cat.transform(user_df["RecipeCategory"]).toarray()
    nutrition = StandardScaler().fit_transform(user_df[["Calories", "FatContent", "ProteinContent", "CarbohydrateContent"]].fillna(0).values)
    final_X = np.hstack([X_ing, X_cat, nutrition])

    user_df["predicted_score"] = model.predict(final_X)

    # Final filtering by nutritional limits
    conditions = (
        (user_df["Calories"] <= calorie_limit) &
        (user_df["FatContent"] <= fat_limit) &
        (user_df["ProteinContent"] <= protein_limit) &
        (user_df["CarbohydrateContent"] <= carb_limit)
    )
    top_recipes = user_df[conditions].nlargest(top_n, "predicted_score")

    return top_recipes[[
        "Name", "RecipeId", "RecipeCategory", "Calories", "FatContent",
        "ProteinContent", "CarbohydrateContent", "RecipeIngredientParts",
        "RecipeIngredientQuantities", "Description", "Images"
    ]].to_dict(orient="records")




def recommend(
    # tfidf_ing_model,
    # tfidf_cat_model,
    liked_ingredients,
    disliked_ingredients,
    preferred_categories,
    calorie_limit,
    fat_limit,
    df = prepare_data() ,
    top_n=10
    ):
    user_df = create_training_data(df.copy(), liked_ingredients, disliked_ingredients, preferred_categories, calorie_limit, fat_limit)
    X, y, tfidf_ing_model, tfidf_cat_model = vectorize_features(user_df)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

    model = RandomForestRegressor()
    model.fit(X_train, y_train)
    X_ing = tfidf_ing_model.transform(user_df["ingredients_str"]).toarray()
    X_cat = tfidf_cat_model.transform(user_df["RecipeCategory"]).toarray()
    nutrition = user_df[["Calories", "FatContent", "ProteinContent", "CarbohydrateContent"]].fillna(0).values
    nutrition = StandardScaler().fit_transform(nutrition)
    
    X = np.hstack([X_ing, X_cat, nutrition])
    user_df["predicted_score"] = model.predict(X)

    user_df = user_df[
        (user_df["Calories"] <= calorie_limit) & 
        (user_df["FatContent"] <= fat_limit)
    ]
    
    top = user_df.nlargest(top_n, "predicted_score")

    # return top_recipes[["Name", "RecipeCategory", "Calories", "FatContent", "RecipeIngredientParts", "predicted_score"]]
    return top[[
            "Name", "RecipeId", "RecipeCategory", "Calories", "FatContent", "ProteinContent" , "CarbohydrateContent" ,
            "RecipeIngredientParts","RecipeIngredientQuantities","Description", "Images"
            # ,"nutrition_score", "final_score"
    ]].to_dict(orient="records")
    
# x ,y = preprocess_recipes(recipes_df)
# # print(x)
# # print(y)
# recommend_recipes_fast([227769,366474],x,y)