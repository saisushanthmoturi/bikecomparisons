# 🏍️ MotoCompare — Advanced 3D Bike Comparison Tool

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen.svg)](https://saisushanthmoturi.github.io/bikecomparisons/)
[![Dataset](https://img.shields.io/badge/Dataset-19k_Bikes-orange.svg)](https://www.kaggle.com/datasets/saisushanthmoturi/all-bikez-curated)

**MotoCompare** is a premium, data-driven web application designed for motorcycle enthusiasts to compare any number of bikes side-by-side with professional-grade analysis and a stunning 3D interactive interface.

![Hero Preview](premium_bike_3d_hero_1775396508850.png)

## ✨ Key Features

- **📂 Massive Database**: Access to over **19,000+ motorcycles and scooters** (2005–2025) across 450+ brands.
- **📊 27+ Specification Fields**: Compare everything from engine displacement and power-to-weight ratios to cooling systems and tire specs.
- **✨ 3D Premium UI**: 
  - **Dynamic Parallax**: Cards tilt and shift in 3D space based on mouse movement.
  - **Glassmorphism**: Elegant, frosted-glass aesthetics with immersive glows.
  - **Lucide Icons**: Professional vector iconography for a classic, high-end feel.
- **🎯 Expert Scoring Engine**: 
  - Automatically calculates an **Expert Score (out of 100)** based on Performance, Comfort, Technology, Reliability (Community Rating), and Value.
  - Identifies a "Best Value Pick" for any comparison list.
- **💡 Smart Analysis**: 
  - **Performance Face-Off**: Instant ranking of the most powerful and efficient bikes.
  - **Buyer's Guide**: Personalized advice on who each bike is best suited for.
  - **Pros & Cons**: Automated breakdown of strengths and weaknesses for every model.
- **🚀 Ultra-Fast Search**: Instant typeahead search powered by a custom-built 2MB JSON index.

## 🛠️ Technology Stack

- **Frontend**: Vanilla HTML5, CSS3 (Advanced 3D Transforms, Flexbox, Grid)
- **Logic**: Vanilla JavaScript (ES6+)
- **Icons**: Lucide Icons
- **Data**: All-Bikez-Curated Dataset (Processed into JSON for sub-200ms lookups)

## 📂 Project Structure

- `index.html`: Main application entry and 3D structure.
- `style.css`: Premium 3D design system and glassmorphism logic.
- `app.js`: Comparison engine, search indexing, and 3D parallax logic.
- `search_index.json`: Lightweight 2MB index for instant search.
- `bikes_data.json`: Full 14MB specification dataset for detailed analysis.

## 🚀 Quick Start (Local Run)

Clone the repository and open `index.html` in your browser. Since the project uses JSON data, it's best to run it via a local server to avoid CORS issues:

```bash
# Using Python
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.

## 📜 Deployment

This project is optimized for static hosting on **GitHub Pages**, **Vercel**, or **Netlify**. 

1. Push code to GitHub.
2. Go to **Settings** -> **Pages**.
3. Select `main` branch and `/root`.
4. Deploy!

---

### 🎨 Design & Logic
Built with ❤️ for the motorcycling community. Data sourced from the *all-bikez-curated* dataset.
