# Proctor Diary Manager

A sophisticated, production-grade management system designed for institutional oversight, enabling faculty (Proctors) to maintain official records (Diary Logs) and dynamic feedback forms for students.

## 🚀 High-Level Features

- **Institutional Design**: A refined, modern, minimalist aesthetic designed for professional use.
- **Bulk Diary Logging**: Proctors can select multiple students simultaneously to record standardized observations or official entries.
- **Dynamic Form Engine**: Proctors can build custom forms with specific questions and assign them to their student pool.
- **Form Submission & Archive**: Students can fill out pending forms and view a persistent history of their previously submitted responses.
- **Role-Based Access**: Secure JWT authentication with strict separation of Proctor and Student capabilities.

## 🛠️ Technology Stack

| Component | Technology |
| :--- | :--- |
| **Frontend** | React (Vite), Vanilla CSS, Axios |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB (Mongoose) |
| **Auth** | JWT (JSON Web Tokens), Bcrypt.js |
| **Design** | Deep Neutral Palette, Bricolage Grotesque, Space Mono |

---

## 💻 Local Setup

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account or local MongoDB instance.

### 2. Clone and Install
```bash
git clone https://github.com/abhaydesu/proctor-diary.git
cd proctor-diary
```

### 3. Backend Setup (`/server`)
1. Navigate to the server directory:
   ```bash
   cd server
   npm install
   ```
2. Create a `.env` file in the `server` directory:
   ```env
   PORT=5001
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_secure_random_secret
   ```
3. Start the server:
   ```bash
   node server.js
   ```

### 4. Frontend Setup (`/client`)
1. Navigate to the client directory:
   ```bash
   cd ../client
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## 📖 Usage Guide

### For Proctors (Faculty)
- **Registration**: Register as a "Proctor" to gain administrator access.
- **Manage Students**: Use the "Diary Entries" tab to add logs. Use the multi-select checklist to post to multiple students at once.
- **Build Forms**: Use "Form Builder" to create custom questionnaires.
- **Review**: Go to "My Forms" and click "Review Responses" to see detailed student submissions.

### For Students
- **Registration**: Register as a "Student" and select your assigned Proctor from the list.
- **Official Records**: View logs posted by your Proctor in the "My Diary" tab.
- **Submissions**: Check "Pending Forms" to fill out assignments.
- **History**: View all past submissions in the "Completed Forms" archive.

---

## 📁 Project Structure
- `client/src/index.css`: Global refined design system.
- `client/src/pages/`: Proctor and Student Dashboard implementations.
- `server/controllers/`: Business logic for Auth, Diary, and Forms.
- `server/models/`: Database schemas for Users, DiaryEntries, Forms, and Responses.
