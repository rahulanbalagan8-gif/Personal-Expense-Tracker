# Personal Expense Tracker 💰

A simple, polished web app to manage personal income and expenses — built with
plain HTML, CSS and JavaScript. No frameworks, no build step, no server:
your data lives in your browser's Local Storage.

## 🚀 Features

- ➕ Add income & expense transactions with **category** and **date**
  (🍔 Food, 🚗 Transport, 🛒 Shopping, 🏠 Housing, 💡 Bills, 🎬 Entertainment,
  🏥 Health, 🎓 Education, 💼 Salary, 📈 Investment, 🎁 Gift, ✨ Other)
- ✏️ **Edit** or 🗑️ delete any transaction
- 🔎 **Search** by description/category, **filter** by type & category,
  **sort** by date, amount or name
- 🎯 **Monthly budget** with a progress bar that warns at 80% and turns red
  when you go over
- 📊 **Stats for this month**: income, expenses, top spending category and
  average daily spend
- 📈 **Charts** (hand-drawn on `<canvas>`, no libraries): income vs expenses
  for the last 6 months, and this month's expenses by category
- ⬇️ **Export** to CSV or JSON, ⬆️ **import** a JSON backup back in
- 🌙 **Dark / light theme** toggle (remembered between visits)
- 💾 Everything saved automatically in Local Storage — old data from v1
  (`{id, description, amount, type}`) keeps working; category and date are
  filled in with defaults
- 📱 Fully responsive, with accessible labels, focus outlines and an
  empty-state message

## 🛠️ Technologies Used

- HTML5
- CSS3 (custom properties for theming)
- Vanilla JavaScript + Canvas API
- Browser Local Storage

## 📂 Project Structure

```
personal-expense-tracker/
├── index.html   # page structure
├── style.css    # styles + light/dark themes
├── script.js    # all app logic
└── README.md
```

## 💻 How to Run

1. Download or clone this repository.
2. Open the project folder.
3. Double-click `index.html` (or serve it with any static server, e.g.
   `python3 -m http.server`).
4. Start managing your expenses!

> 💡 Tip: use **⬇ JSON** regularly to keep a backup of your data, and
> **⬆ Import JSON** to restore it on another browser or device.

## 👨‍💻 Author

Created as a beginner web development project.

## 📌 Project Status

Completed - Version 2.0 ✨
