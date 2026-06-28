# AlgoMentor AI - AI-powered DSA Tutor Agent

AlgoMentor AI is a full-stack web application that serves as a highly interactive, personalized Data Structures and Algorithms (DSA) tutor. It utilizes the Gemini AI API to provide intelligent conversations, customized coding exercises, interactive quizzes, automated code reviews, and tracks learning progress using adaptive difficulty and structured roadmaps.

## Features

1. **Intelligent DSA Chat**: Conversational interface optimized to teach DSA topics, guide users step-by-step, and explain concepts visually using ASCII diagrams or code snippets.
2. **Topic Explanations**: A sidebar list of 10 core DSA topics ranging from basic Arrays to Dynamic Programming and Dijkstra's Algorithm.
3. **Practice Arena**: Automatically generates coding problems based on the selected topic and difficulty (Easy, Medium, Hard). Users can write and submit their code for analysis.
4. **Adaptive MCQ Quiz Mode**: Generates multiple-choice questions on chosen DSA topics. The engine is adaptive—it increases difficulty as you answer correctly and simplifies concepts if you make mistakes.
5. **Code Reviewer**: Analyzes time/space complexity (Big O) and checks for logic bugs, recommending optimized solutions.
6. **Study Memory & Dashboard**: Tracks completed topics, average quiz score, current difficulty, weak areas, and strong areas. Saved locally in browser memory.
7. **Roadmap Recommender**: Automatically guides the student on what topic to learn next based on standard pedagogical order.
8. **Session Summarizer**: Summarizes topics covered, mistakes made, and gives actionable advice for the next session.

---

## Technical Stack

- **Frontend**: HTML5, Vanilla CSS3 (custom glassmorphism, responsive transitions), Vanilla JavaScript (state management, regex-based Markdown parsing, dynamic HTML templates).
- **Backend**: Node.js, Express.js.
- **AI Engine**: Google Gen AI SDK (`@google/generative-ai`) mapping to Gemini models.
- **Deployment**: Vercel Serverless Function architecture.

---

## Getting Started

### 1. Prerequisites
- Node.js installed (v18 or higher recommended).
- A Google Gemini API Key from [Google AI Studio](https://aistudio.google.com/).

### 2. Installation
Clone or navigate to the repository directory and install dependencies:
```bash
npm install
```

### 3. Environment Setup
Create a `.env` file in the root of the project directory:
```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3000
```

### 4. Running Locally
Start the server in development mode:
```bash
npm start
```
Once started, open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## Vercel Deployment

Deploying is easy with the Vercel CLI or through Git integration.

1. **Install Vercel CLI** (if not already installed):
   ```bash
   npm install -g vercel
   ```
2. **Deploy**:
   ```bash
   vercel
   ```
3. Make sure to add the `GEMINI_API_KEY` to your project's Environment Variables in the Vercel Dashboard settings.
