🌦 Weather Lookup – A Beautiful Real-Time Weather Web App

A modern, fast, and elegant weather application built using Python (Flask), HTML, CSS, and JavaScript.
It fetches real-time weather details from the OpenWeatherMap API and provides a clean UI with dark/light theme toggle and live location suggestions using Geocoding.

✨ Features
✅ Real-Time Weather Fetching

Enter any location or use your device location to fetch temperature, humidity, windspeed, cloud coverage, sunrise/sunset time, and more.

🎨 Modern UI with Glassmorphism

Designed with a clean, aesthetic interface featuring card layouts, gradients, and smooth animations.

🌗 Dark & Light Theme Toggle

Beautiful animated theme switch with local storage support to remember user preference.

🧠 Smart Autocomplete (Address Suggestions)

As you type, suggestions for cities and locations appear using OpenWeatherMap Geocoding API.

📍 Use My Location

Fetch weather based on current GPS coordinates using the browser’s Geolocation API.

📱 Responsive Design

Works smoothly on both desktop and mobile screens.

🛠 Tech Stack
Technology	Purpose
Python (Flask)	Backend server, API routing
HTML / CSS / JavaScript	Frontend UI & interactions
OpenWeatherMap API	Weather + Geocoding data
dotenv	Secure API key loading
Fetch API	AJAX calls from frontend
Glassmorphism + animations	Modern UI experience
📦 Project Structure
Weather_App/
│── app.py
│── .env
│── README.md
│
├── templates/
│     └── index.html
│
├── static/
│     ├── styles.css
│     └── script.js
│
└── .venv/ (virtual environment)

🔑 API Key Setup (IMPORTANT)

Create a free account at
👉 https://openweathermap.org/

Copy your API Key.

Inside your project root, create a file named .env:

OPENWEATHER_API_KEY=your_api_key_here


DO NOT commit .env to GitHub.

🚀 Running the Project Locally (PyCharm or VS Code)
1️⃣ Create & activate a virtual environment
python -m venv .venv


Activate it:

Windows:

.venv\Scripts\activate

2️⃣ Install dependencies
pip install flask python-dotenv requests

3️⃣ Run the Flask server
python app.py

4️⃣ Open the app

Visit:

http://127.0.0.1:5000

🔍 How the Autocomplete Works

JavaScript listens to input events in the search bar.

It sends a request to:

/geocode?q=your_input


Flask forwards it to OpenWeatherMap’s Direct Geocoding API.

Results are formatted and returned as a clean suggestion list.

Selecting a suggestion auto-fills the input and fetches weather.

📸 Screenshots (Add yours here!)

You can add images like this:

![Dark Mode UI](screenshots/dark.png)
![Light Mode UI](screenshots/light.png)


Create a /screenshots/ folder and upload images.

🧩 Future Enhancements

Here are options you can add later:

7-day forecast display

Weather-based animated backgrounds

Save favorite cities

Multi-language support

PWA support (Installable app)

Want help implementing any of these? I can add them!

💡 Credits

OpenWeatherMap API – Weather and geocoding

Flask – Lightweight Python backend

Developer: Abhishuman Roy (abhishuman18) and Arushi Sengupta (arushi23git)

🛡 License

This project is open-source and can be used freely.
