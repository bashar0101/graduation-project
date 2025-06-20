from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from model_utils import prepare_data, recommend_meals
from needs_prediction import predict_needs
from sklearn.feature_extraction.text import TfidfVectorizer
from recommendation_model import preprocess_recipes, recommend , recommend_new, recommend_recipes_fast , vectorize_features  #, create_training_data
import time
# from fastapi.middleware.cors import CORSMiddleware




app = Flask(__name__)
CORS(app)

# Load and preprocess recipes once to reuse
recipes_df = prepare_data() 


# this is for the old method
tfidf_ing = TfidfVectorizer()
tfidf_matrix_ing = tfidf_ing.fit_transform(recipes_df["ingredients_str"])

tfidf_cat = TfidfVectorizer()
tfidf_matrix_cat = tfidf_cat.fit_transform(recipes_df["RecipeCategory"])

@app.route("/predict", methods=["POST"])
def predict():
    start_time = time.time()
    data = request.json
    
    age = data.get("age")
    gender = data.get("gender")
    weight = data.get("weight")
    height = data.get("height") 
    activity_level = data.get("activity_level") 
    goal = data.get("goal")
    
    prediction = predict_needs(
        age=age,   
        gender=gender,
        weight=weight,
        height=height,
        activity_level=activity_level,
        goal=goal
    )
    # تحويل كل قيمة من numpy.float32 إلى float عادي
    prediction = {k: float(v) for k, v in prediction.items()}
    
    elapsed_time = time.time() - start_time
    print(f"predict_needs operation time: {elapsed_time:.4f} seconds")
    # print(f"Predicted values: {prediction}")
    return jsonify(prediction)

@app.route("/recommend2", methods=["POST"])
def recommend2():
    data = request.json
    start_time = time.time()
    liked = data.get("liked_ingredients", [])
    disliked = data.get("disliked_ingredients", [])
    calorie_limit = data.get("calorie_limit", )
    recipe_category = data.get("recipe_category")
    fat_limit = data.get("fat_limit", )
    goal = data.get("goal", )


    results = recommend_meals(
        tfidf_ing=tfidf_ing,
        tfidf_matrix_ing=tfidf_matrix_ing,
        tfidf_cat=tfidf_cat,
        tfidf_matrix_cat=tfidf_matrix_cat,
        df=recipes_df,
        liked_ingredients=liked,
        disliked_ingredients=disliked,
        calorie_limit=calorie_limit,
        fat_limit=fat_limit,
        goal=goal,
        preferred_categories=recipe_category,
        top_n=50
    )
    elapsed_time = time.time() - start_time
    print(f"recommend2 operation time: {elapsed_time:.4f} seconds")

    return jsonify(results)


@app.route("/recommend", methods=["POST"])
def recommend3():
    data = request.json
    start_time = time.time()
    liked = data.get("liked_ingredients", [])
    disliked = data.get("disliked_ingredients", [])
    calorie_limit = data.get("calorie_limit", )
    recipe_category = data.get("recipe_category")
    fat_limit = data.get("fat_limit", )
    protein_limit = data.get("protein_limit", )
    carb_limit = data.get("carb_limit", )
    goal = data.get("goal", )
    
    results = recommend_new(
        liked,
        disliked,
        recipe_category,
        calorie_limit,
        fat_limit,
        protein_limit,
        carb_limit,
        df = recipes_df,
        top_n=10
    )
    elapsed_time = time.time() - start_time
    print(f"recommend3 operation time: {elapsed_time:.4f} seconds")

    return jsonify(results)


# changes are here 
# global recipes_df, full_feature_matrix
df, full_feature_matrix = preprocess_recipes(recipes_df)
# changes are here 

@app.route('/recommendR', methods=['POST'])
def recommend():
    data = request.get_json()

    if 'liked_recipes' not in data:
        return jsonify({"error": "Missing liked_recipes in request"}), 400

    liked_ids = data['liked_recipes']
    
    try:
# changes are here 
        results = recommend_recipes_fast(liked_ids, df,full_feature_matrix)
# changes are here 
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)

