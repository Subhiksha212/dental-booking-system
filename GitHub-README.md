# 🦷 Dental Care Management System

## 👥 Team Development Guide (9 Members)

---

## 🎯 Goal

To ensure smooth collaboration among all team members while building the project without conflicts or confusion.

---

## 🧠 Basic Rules (IMPORTANT)

* ❌ Never push directly to `main`
* ❌ Don’t work on the same file simultaneously
* ✅ Always pull latest code before starting
* ✅ Use branches for every feature
* ✅ Use pull requests (PR) before merging

---

## 🔧 Git Workflow (Follow Strictly)

### 1️⃣ Clone the Repository (only first time)

```bash
git clone https://github.com/Dineshkanna-FSDev/dental-booking-system.git
cd dental-care-management-system
```

---

### 2️⃣ Always pull latest changes before working

```bash
git pull origin main
```

---

### 3️⃣ Create a new branch for your task

```bash
git checkout -b feature-yourtask
```

📌 Examples:

* feature-login
* feature-booking
* feature-dashboard
* feature-hod-charts

---

### 4️⃣ Work on your feature

---

### 5️⃣ Add and commit changes

```bash
git add .
git commit -m "Describe your changes"
```

---

### 6️⃣ Push your branch

```bash
git push origin feature-yourtask
```

---

### 7️⃣ Create Pull Request (PR)

* Go to GitHub
* Click **Compare & Pull Request**
* Add description
* Submit PR

---

### 8️⃣ Review & Merge

* Team lead reviews
* Then merge to `main`

---

## 📂 Project Structure

```bash
dental-care-management-system/
├── frontend/
├── backend/
├── DB/
├── README.md
```

---

## ⚠️ Avoid Merge Conflicts

* Always run:

```bash
git pull origin main
```

before starting work

* Use different branches
* Don’t edit same file without coordination

---

## 🗂️ Task Management

Use:

* GitHub Issues
  or
* Trello

Assign tasks like:

* Login system
* Appointment booking
* Admin dashboard
* HOD charts

---

## 🔥 Example Workflow

👨‍💻 Member 1:

```bash
git checkout -b feature-login
```

👨‍💻 Member 2:

```bash
git checkout -b feature-dashboard
```

👉 Both can work simultaneously without conflict

---

## 💡 Best Practices

* Write meaningful commit messages
* Keep commits small and clear
* Test before pushing
* Communicate with team

---

## 🚀 Final Workflow Summary

👉 Branch → Work → Commit → Push → Pull Request → Merge

---

## 📌 Important Note

This system is used in real companies.
Following this properly = **professional development workflow**

---

## 👨‍💻 Maintained by

Dinesh Kanna R
