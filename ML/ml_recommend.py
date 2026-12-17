#!/usr/bin/env python3
"""
ML Recommendation script for the travel planner.
Accepts user preferences as a JSON string via CLI argument,
runs KNN to find top 3 similar destinations, and outputs JSON.

Usage:
  python ml_recommend.py '{"budget":"medium","type":"beach","season":"summer","activities":"yes","popularity":"most"}'
"""

import sys
import json
import os
import pandas as pd
from sklearn.neighbors import NearestNeighbors

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No input provided"}))
        sys.exit(1)

    try:
        user_prefs = json.loads(sys.argv[1])
    except json.JSONDecodeError as e:
        print(json.dumps({"error": f"Invalid JSON input: {str(e)}"}))
        sys.exit(1)

    # Resolve CSV path relative to this script's directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    csv_path = os.path.join(script_dir, "travel_data_updated.csv")

    if not os.path.exists(csv_path):
        print(json.dumps({"error": f"CSV file not found at {csv_path}"}))
        sys.exit(1)

    # Load CSV
    data = pd.read_csv(csv_path)

    # Encoding maps (convert text -> numbers)
    mapping = {
        "budget": {"low": 0, "medium": 1, "high": 2},
        "type": {"temple": 0, "nature": 1, "historical": 2, "city": 3, "beach": 4,
                 "adventure": 5, "desert": 6, "hillstation": 7, "wildlife": 8},
        "season": {"winter": 0, "summer": 1, "monsoon": 2},
        "activities": {"no": 0, "yes": 1},
        "popularity": {"least": 0, "average": 1, "most": 2}
    }

    for col in mapping:
        data[col] = data[col].str.strip().str.lower().map(mapping[col])

    # Handle NaN values after mapping (unmapped categories)
    for column in data.columns:
        if column != "place" and data[column].isnull().any():
            mode_value = data[column].mode()[0]
            data[column] = data[column].fillna(mode_value)

    # Features
    X = data.drop("place", axis=1)

    # Fit KNN model
    model = NearestNeighbors(n_neighbors=min(6, len(X)))
    model.fit(X)

    # Parse user input and encode it
    user_budget = user_prefs.get("budget", "medium").strip().lower()
    user_type = user_prefs.get("type", "nature").strip().lower()
    user_season = user_prefs.get("season", "winter").strip().lower()
    user_activities = user_prefs.get("activities", "no").strip().lower()
    user_popularity = user_prefs.get("popularity", "most").strip().lower()

    encoded_input = [
        mapping["budget"].get(user_budget, 1),
        mapping["type"].get(user_type, 1),
        mapping["season"].get(user_season, 0),
        mapping["activities"].get(user_activities, 0),
        mapping["popularity"].get(user_popularity, 2),
    ]

    user_input = pd.DataFrame([encoded_input], columns=X.columns)

    # Find similar places
    distances, indices = model.kneighbors(user_input)

    # Collect top 3 unique places
    recommended = []
    for idx, dist in zip(indices[0], distances[0]):
        place = data.iloc[idx]["place"]
        if place not in [r["place"] for r in recommended]:
            row = data.iloc[idx]
            # Reverse-map encoded values back to labels for display
            reverse_type = {v: k for k, v in mapping["type"].items()}
            reverse_budget = {v: k for k, v in mapping["budget"].items()}
            reverse_season = {v: k for k, v in mapping["season"].items()}
            reverse_popularity = {v: k for k, v in mapping["popularity"].items()}

            recommended.append({
                "place": place,
                "type": reverse_type.get(int(row["type"]), "nature"),
                "budget": reverse_budget.get(int(row["budget"]), "medium"),
                "season": reverse_season.get(int(row["season"]), "winter"),
                "activities": "yes" if int(row["activities"]) == 1 else "no",
                "popularity": reverse_popularity.get(int(row["popularity"]), "average"),
                "distance": round(float(dist), 4)
            })
        if len(recommended) == 3:
            break

    print(json.dumps({"recommendations": recommended}))

if __name__ == "__main__":
    main()
