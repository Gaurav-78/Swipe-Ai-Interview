🚀 Swipe AI-Powered Interview Assistant

An AI-powered interview assistant built with React + Hugging Face.
It simulates a real interview environment with automated resume parsing, timed AI-generated questions, scoring, and an interviewer dashboard.

📌 Features

Resume Upload (PDF/DOCX) → Extracts Name, Email, Phone automatically.

Missing Fields Handling → Chatbot prompts for any missing info before starting.

AI-Generated Questions

6 total questions: 2 Easy → 2 Medium → 2 Hard.

Dynamic question generation using Hugging Face.

Timers Per Question

Easy: 20s

Medium: 60s

Hard: 120s

Auto-submit when timer ends.

AI Answer Evaluation

Hugging Face evaluates each answer.

Provides score + feedback.

Final Summary

AI generates a short report + total score for each candidate.

Dual Tabs UI

Interviewee → Chatbot flow, resume upload, questions, and progress.

Interviewer Dashboard → Candidate list, scores, chat history, AI summary.

Search + sort functionality.

Persistence

All data stored locally with redux-persist.

Closing/reopening browser restores progress.

“Welcome Back” modal for unfinished sessions.

Clean Modern UI

Built with Ant Design components + custom chat bubbles.

🛠 Tech Stack

Frontend: React, Redux Toolkit, Redux Persist, Ant Design

Backend/AI: openai

File Parsing: pdf-parse, mammoth (for DOCX)

Deployment: Vercel 

⚙️ Setup Instructions (Run Locally)

Clone the repo

git remote add origin https://github.com/Gaurav-78/Swipe-Ai-Interview.git
cd swipe-ai-interview


Install dependencies

npm install


Set up environment variables

Create a .env file in root:

REACT_APP_OPENAI_API_KEY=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


Run development server

npm start


App runs on 👉 http://localhost:3000/

Build for production

npm run build

🌍 Deployment

Live Demo: https://swipe-ai-interview-teal.vercel.app/

)

🎥 Demo Video

Watch a 2–5 minute demo video here:
👉 Demo Video Link

https://drive.google.com/file/d/1XsqPYF0gHsUVNT8ApI1VUy1UbBWc0qF3/view?usp=sharing

📄 License

This project is for Swipe Internship Assessment. Free to use for educational/demo purposes.
