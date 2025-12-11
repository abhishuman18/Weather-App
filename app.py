# app.py
import os
from datetime import datetime
from dotenv import load_dotenv
import requests
from flask import Flask, render_template, request, jsonify

# load env first
load_dotenv()
API_KEY = os.getenv("OPENWEATHER_API_KEY")

# print masked key once in reloader child
if API_KEY and os.environ.get("WERKZEUG_RUN_MAIN") == "true":
    masked = API_KEY[:4] + "..." + API_KEY[-4:] if len(API_KEY) > 8 else "****"
    print(f"OPENWEATHER_API_KEY loaded (masked): {masked}")
elif not API_KEY and os.environ.get("WERKZEUG_RUN_MAIN") == "true":
    print("OPENWEATHER_API_KEY NOT FOUND in environment — /weather and /geocode will return an error until you set it.")

OWM_WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather"
OWM_GEOCODE_DIRECT = "http://api.openweathermap.org/geo/1.0/direct"  # direct geocoding

app = Flask(__name__, static_folder="static", template_folder="templates")


@app.route("/")
def index():
    return render_template("index.html")


def k_to_dt(ts, tz_offset=0):
    if ts is None:
        return None
    try:
        dt = datetime.utcfromtimestamp(int(ts) + int(tz_offset))
        return dt.isoformat(sep=" ", timespec="seconds")
    except Exception:
        return None


@app.route("/weather", methods=["POST"])
def get_weather():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "No JSON body provided. POST JSON like {\"location\":\"City\"}"}), 400

    if not API_KEY:
        return jsonify({"error": "Server not configured with OpenWeatherMap API key"}), 500

    location = (data.get("location") or "").strip()
    lat = data.get("lat")
    lon = data.get("lon")

    if not location and (lat is None or lon is None):
        return jsonify({"error": "Please provide a city name (location) or both lat and lon"}), 400

    params = {"appid": API_KEY, "units": "metric"}
    if location:
        params["q"] = location
    else:
        try:
            params["lat"] = float(lat)
            params["lon"] = float(lon)
        except Exception:
            return jsonify({"error": "Invalid lat/lon values"}), 400

    try:
        resp = requests.get(OWM_WEATHER_URL, params=params, timeout=10)
    except requests.RequestException as e:
        return jsonify({"error": "Failed to contact OpenWeatherMap", "details": str(e)}), 502

    if resp.status_code != 200:
        try:
            payload = resp.json()
            msg = payload.get("message") or payload
        except Exception:
            msg = resp.text
        return jsonify({"error": "OpenWeatherMap error", "details": msg, "status_code": resp.status_code}), resp.status_code

    try:
        payload = resp.json()
    except ValueError:
        return jsonify({"error": "Invalid response from OpenWeatherMap"}), 502

    try:
        weather = payload.get("weather", [{}])[0]
        main = payload.get("main", {})
        wind = payload.get("wind", {})
        sys = payload.get("sys", {})
        clouds = payload.get("clouds", {})
        tz_offset = payload.get("timezone", 0)

        result = {
            "location_name": f"{payload.get('name','')}, {sys.get('country','')}".strip(", "),
            "weather_main": weather.get("main", ""),
            "weather_desc": weather.get("description", ""),
            "icon": weather.get("icon"),
            "temp_c": main.get("temp"),
            "feels_like_c": main.get("feels_like"),
            "temp_min_c": main.get("temp_min"),
            "temp_max_c": main.get("temp_max"),
            "humidity": main.get("humidity"),
            "pressure": main.get("pressure"),
            "wind_speed_m_s": wind.get("speed"),
            "wind_deg": wind.get("deg"),
            "clouds_pct": clouds.get("all"),
            "sunrise": k_to_dt(sys.get("sunrise"), tz_offset),
            "sunset": k_to_dt(sys.get("sunset"), tz_offset),
            "timezone_offset": tz_offset,
            "raw": payload,
        }
    except Exception as e:
        return jsonify({"error": "Unexpected response structure", "details": str(e)}), 502

    return jsonify({"success": True, "data": result})


@app.route("/geocode", methods=["GET"])
def geocode():
    """
    Simple proxy for OpenWeatherMap direct geocoding API.
    Query param: q (string), optional limit (int)
    Returns: list of suggestions with name, display_name, lat, lon, country, state
    """
    q = (request.args.get("q") or "").strip()
    if not q:
        return jsonify([])

    if not API_KEY:
        return jsonify({"error": "Server not configured with OpenWeatherMap API key"}), 500

    try:
        limit = int(request.args.get("limit", 6))
    except Exception:
        limit = 6

    params = {"q": q, "limit": limit, "appid": API_KEY}
    try:
        resp = requests.get(OWM_GEOCODE_DIRECT, params=params, timeout=6)
    except requests.RequestException as e:
        return jsonify({"error": "Geocoding request failed", "details": str(e)}), 502

    if resp.status_code != 200:
        try:
            payload = resp.json()
            msg = payload.get("message") or payload
        except Exception:
            msg = resp.text
        return jsonify({"error": "Geocoding error", "details": msg, "status_code": resp.status_code}), resp.status_code

    try:
        data = resp.json()
    except ValueError:
        return jsonify({"error": "Invalid geocoding response"}), 502

    # Normalize suggestions
    suggestions = []
    for item in data:
        # item has: name, local_names (optional), lat, lon, country, state (optional)
        name = item.get("name")
        country = item.get("country", "")
        state = item.get("state", "")
        lat = item.get("lat")
        lon = item.get("lon")
        # create a friendly display name
        parts = [p for p in (name, state, country) if p]
        display = ", ".join(parts)
        suggestions.append({
            "name": name,
            "display_name": display,
            "lat": lat,
            "lon": lon,
            "country": country,
            "state": state
        })
    return jsonify(suggestions)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
