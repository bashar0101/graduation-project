import numpy as np
from sklearn.preprocessing import LabelEncoder , StandardScaler
import joblib 
import pandas as pd 


# Load scaler and model

scaler = joblib.load('scaler.pkl')
# calories_scaler = joblib.load('calories_scaler.pkl')
calories_model = joblib.load('calories_model.pkl')
# protien_scaler = joblib.load('protein_scaler.pkl')
protien_model = joblib.load('protein_model.pkl')
# fat_scaler = joblib.load('fat_scaler.pkl')
fat_model = joblib.load('fat_model.pkl')
# carbs_scaler = joblib.load('carbs_scaler.pkl')
carbs_model = joblib.load('carbs_model.pkl')




# Prepare label encoders with known classes (replace with your actual classes)
gender_encoder = LabelEncoder()
gender_encoder.classes_ = np.array(['female', 'male'])

activity_encoder = LabelEncoder()
activity_encoder.classes_ = np.array(["moderate", "light","active","very_active","sedentary"])

goal_encoder = LabelEncoder()
goal_encoder.classes_ = np.array(["maintain_weight", "gain_muscle","lose_weight"])
 
 
## this is the orginal code 
## this is the orginal code 
## this is the orginal code 
## this is the orginal code 
## this is the orginal code 
## this is the orginal code 


def predict_needs(age,gender,weight,height,activity_level,goal):
    # scaler = StandardScaler()
    # Encode categorical
    gender_encoded = gender_encoder.transform([gender])[0]
    activity_encoded = activity_encoder.transform([activity_level])[0]
    goal_encoded = goal_encoder.transform([goal])[0]

    # Prepare numeric features as expected by the scaler/model
    numeric_features = np.array([[age, gender_encoded, weight, height, activity_encoded, goal_encoded]])
    scaled_numeric = scaler.transform(numeric_features)

    # The model expects the same number/order of features as in training, so use scaled_numeric directly
    input_features = scaled_numeric

    # Predict
    fat_prediction = fat_model.predict(input_features)
    protien_prediction = protien_model.predict(input_features)
    calories_prediction = calories_model.predict(input_features)
    carbs_prediction = carbs_model.predict(input_features)
    print(f"Predicted value: {fat_prediction[0]:.2f} g fat, {protien_prediction[0]:.2f} g protein, {calories_prediction[0]:.2f} calories, {carbs_prediction[0]:.2f} g carbs")
    return {
        "fat": fat_prediction[0],
        "protein": protien_prediction[0],
        "calories": calories_prediction[0],
        "carbs": carbs_prediction[0]
    }

