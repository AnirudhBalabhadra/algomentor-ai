const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from 'public' folder
app.use(express.static(path.join(__dirname, '../public')));

// Initialize Gemini client helper
let genAI = null;
let model = null;

if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined in environment variables. Running in mock/fallback mode until key is supplied.");
}

// Middleware to check if GEMINI_API_KEY is available
const verifyApiKey = (req, res, next) => {
  if (!process.env.GEMINI_API_KEY || !genAI) {
    // If API key is missing, provide a friendly JSON response letting frontend handle it
    return res.status(200).json({
      isDemoMode: true,
      message: "API Key Missing. To interact with the live AI tutor, create a '.env' file in the workspace root with 'GEMINI_API_KEY=your_key' or add it to Vercel environment variables.",
      // Provide fallback data so the application is still testable and browseable as a demo
      demoData: getFallbackDemoData(req.path, req.body)
    });
  }
  next();
};

// Route: Chat endpoint
app.post('/api/chat', verifyApiKey, async (req, res) => {
  try {
    const { messages, topic, difficulty } = req.body;
    if (!messages || messages.length === 0) {
      return res.status(400).json({ error: "Messages array is required" });
    }

    const systemInstruction = `You are AlgoMentor AI, an expert, supportive, and highly interactive DSA (Data Structures and Algorithms) tutor.
Your goal is to teach the user DSA step-by-step.
When explaining concepts:
- Keep responses concise, clean, and highly readable.
- Use clear markdown, lists, and tables.
- Use ASCII art/diagrams to explain data structures visually (e.g. tree links, linked list nodes, stacks).
- Provide coding solutions only when asked or to demonstrate a point, using Javascript/Python syntax.
- Guide the user towards the solution rather than just spitting out code.
- If the current topic is "${topic || 'General DSA'}", focus your analogies and explanations on it.
- Keep the conversational context of difficulty "${difficulty || 'Easy'}". Underline concepts appropriately.`;

    // The last message must always be the user's current prompt
    const currentMessage = messages[messages.length - 1].content;

    // Build a valid Gemini history from all messages EXCEPT the last one.
    // Rules: must start with 'user', must strictly alternate user→model→user→model...
    // Strip any leading assistant/model messages, then enforce alternation.
    const priorMessages = messages.slice(0, -1);

    // Find first user message index
    const firstUserIdx = priorMessages.findIndex(m => m.role === 'user');

    let formattedHistory = [];
    if (firstUserIdx !== -1) {
      const trimmed = priorMessages.slice(firstUserIdx);
      // Enforce strict alternation: collect only valid consecutive pairs (user, model)
      let expectedRole = 'user';
      for (const msg of trimmed) {
        const geminiRole = msg.role === 'assistant' ? 'model' : msg.role;
        if (geminiRole === expectedRole) {
          formattedHistory.push({ role: geminiRole, parts: [{ text: msg.content }] });
          expectedRole = expectedRole === 'user' ? 'model' : 'user';
        }
        // Skip messages that break alternation (e.g. two consecutive user or model messages)
      }
      // History must end with 'model' for the next sendMessage to be 'user'.
      // If it ends with 'user', pop it off (it will be re-sent as currentMessage context is enough).
      if (formattedHistory.length > 0 && formattedHistory[formattedHistory.length - 1].role === 'user') {
        formattedHistory.pop();
      }
    }

    const chat = model.startChat({
      history: formattedHistory,
      generationConfig: { temperature: 0.7 },
      systemInstruction: { parts: [{ text: systemInstruction }] }
    });

    const result = await chat.sendMessage(currentMessage);
    const responseText = result.response.text();

    res.json({ content: responseText });
  } catch (error) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({ error: "Failed to generate chat response from Gemini: " + error.message });
  }
});

// Route: Generate MCQ Quiz Question
app.post('/api/quiz', verifyApiKey, async (req, res) => {
  try {
    const { topic, difficulty } = req.body;
    if (!topic) return res.status(400).json({ error: "Topic is required" });

    const prompt = `Generate a single Multiple Choice Question (MCQ) about the Data Structures & Algorithms topic "${topic}".
The difficulty level is "${difficulty || 'Easy'}".
You must output a JSON object containing:
1. "question": The question text. Make it challenging and context-specific.
2. "options": An array of 4 choices (strings).
3. "correctAnswer": The correct option (must match one of the choices exactly).
4. "explanation": A detailed, clear explanation of why this answer is correct and why the others are incorrect.

Return ONLY the JSON object. Do not include markdown code block characters like \`\`\`json. Output valid JSON.`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    // Strip any markdown code fences the model may add
    const cleaned = responseText.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
    res.json(JSON.parse(cleaned));
  } catch (error) {
    console.error("Error in /api/quiz:", error);
    res.status(500).json({ error: "Failed to generate quiz: " + error.message });
  }
});

// Route: Generate Coding Practice Problem
app.post('/api/practice', verifyApiKey, async (req, res) => {
  try {
    const { topic, difficulty } = req.body;
    if (!topic) return res.status(400).json({ error: "Topic is required" });

    const prompt = `Generate a coding problem related to the DSA topic "${topic}".
The difficulty level is "${difficulty || 'Easy'}".
You must output a JSON object containing:
1. "title": A descriptive title of the challenge.
2. "difficulty": "${difficulty || 'Easy'}".
3. "description": A clear description of the problem, including the goal and instructions.
4. "examples": An array of 1 or 2 objects, each containing "input" and "output" properties as strings.
5. "constraints": An array of strings representing code constraints (e.g., array length, node count limits, time complexity limits).
6. "starterCode": JavaScript template to write the solution inside, including function signature and return placeholder.

Return ONLY the JSON object. Do not include markdown code block characters like \`\`\`json. Output valid JSON.`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleaned = responseText.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
    res.json(JSON.parse(cleaned));
  } catch (error) {
    console.error("Error in /api/practice:", error);
    res.status(500).json({ error: "Failed to generate practice problem: " + error.message });
  }
});

// Route: Code Review & Optimizations
app.post('/api/review', verifyApiKey, async (req, res) => {
  try {
    const { code, problemDescription, topic } = req.body;
    if (!code) return res.status(400).json({ error: "Code is required" });

    const prompt = `Review the following code solution written for the DSA topic "${topic || 'General'}".
Problem Description context:
${problemDescription || 'N/A'}

User's Code:
\`\`\`javascript
${code}
\`\`\`

Perform an expert code analysis. You must output a JSON object containing:
1. "timeComplexity": The Big-O time complexity (e.g., "O(N)", "O(N log N)") with brief reasoning.
2. "spaceComplexity": The Big-O space complexity (e.g., "O(1)", "O(N)") with brief reasoning.
3. "bugs": A list of bugs, syntax errors, or logical flaws found. If none, write "None".
4. "optimizations": Recommendations on how to optimize runtime, space, readability, or syntax.
5. "refactoredCode": A clean, corrected, optimized version of the JavaScript code.
6. "reviewText": A paragraph of tutor-like encouraging feedback analyzing the user's approach.

Return ONLY the JSON object. Do not include markdown code block characters like \`\`\`json. Output valid JSON.`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleaned = responseText.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
    res.json(JSON.parse(cleaned));
  } catch (error) {
    console.error("Error in /api/review:", error);
    res.status(500).json({ error: "Failed to perform code review: " + error.message });
  }
});

// Route: Generate Session Summary
app.post('/api/session-summary', verifyApiKey, async (req, res) => {
  try {
    const { sessionHistory, progress } = req.body;
    if (!sessionHistory) return res.status(400).json({ error: "Session history is required" });

    const prompt = `Analyze the student's study session and generate a detailed pedagogical Session Summary.
Session logs:
- Topics studied in this session: ${JSON.stringify(sessionHistory.topics)}
- Quiz results (correct/total): ${sessionHistory.quizzesCorrect}/${sessionHistory.quizzesTaken}
- Attempted practice coding problems: ${JSON.stringify(sessionHistory.problems)}
- Registered mistakes/struggles: ${JSON.stringify(sessionHistory.mistakes)}
- Current overall progress statistics: ${JSON.stringify(progress)}

You must output a JSON object containing:
1. "topicsLearned": A list of 1-3 topics that the user studied or improved in.
2. "mistakesMade": A summary of errors, misunderstandings, or weak points noticed (e.g., "Struggled with boundary conditions in arrays" or "Missed space complexity details in recursion").
3. "suggestedNextTopic": The recommended next topic to study and why.
4. "encouragingFeedback": A supportive, motivational conclusion note from the AI DSA Tutor.

Return ONLY the JSON object. Do not include markdown code block characters like \`\`\`json. Output valid JSON.`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleaned = responseText.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
    res.json(JSON.parse(cleaned));
  } catch (error) {
    console.error("Error in /api/session-summary:", error);
    res.status(500).json({ error: "Failed to generate session summary: " + error.message });
  }
});

// Catch-all: serve frontend app index.html for undefined routes (so HTML routing functions correctly)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Demo fallback data generator when API key is missing
function getFallbackDemoData(routePath, body) {
  const topic = body.topic || 'General';
  const difficulty = body.difficulty || 'Easy';
  
  if (routePath.includes('chat')) {
    return {
      content: `👋 **[DEMO MODE]** I am running in demo mode because a **GEMINI_API_KEY** was not provided.

Here is a quick overview of **${topic}** (Difficulty: **${difficulty}**):

\`\`\`javascript
// Example code structure for ${topic}
console.log("Welcome to AlgoMentor AI!");
\`\`\`

To enable full conversational capability, please setup your Gemini API Key in the workspace root \`.env\` file.`
    };
  } else if (routePath.includes('quiz')) {
    return {
      question: `[Demo] What is the typical worst-case time complexity of lookup in ${topic}?`,
      options: [
        "O(1)",
        "O(log N)",
        "O(N)",
        "O(N^2)"
      ],
      correctAnswer: "O(N)",
      explanation: "In the worst case scenario, lookup functions in structures (like unbalanced trees or linear lists) take O(N) time since we may have to traverse all elements."
    };
  } else if (routePath.includes('practice')) {
    return {
      title: `Reverse a structure of ${topic}`,
      difficulty: difficulty,
      description: `Given a structure representing ${topic}, implement a function to reverse its elements in place.`,
      examples: [
        { input: "[1, 2, 3]", output: "[3, 2, 1]" }
      ],
      constraints: [
        "Time complexity must be O(N).",
        "Space complexity must be O(1) auxiliary space."
      ],
      starterCode: `function reverseDemo(data) {\n  // [Demo Mode] Write code here\n  return data;\n}`
    };
  } else if (routePath.includes('review')) {
    return {
      timeComplexity: "O(N)",
      spaceComplexity: "O(1)",
      bugs: "None identified in demo mode.",
      optimizations: "Consider adding boundary conditions to check if inputs are null or empty.",
      refactoredCode: `function optimizedDemo(data) {\n  if (!data) return [];\n  // Optimized solution\n  return data;\n}`,
      reviewText: "In demo mode, this is a mock code review. Your code has O(N) complexity which is optimal!"
    };
  } else if (routePath.includes('session-summary')) {
    return {
      topicsLearned: [topic],
      mistakesMade: ["Demo mistake log: key lookup boundary cases."],
      suggestedNextTopic: "Stacks & Queues",
      encouragingFeedback: "Excellent work studying in demo mode! Configure your API key to get personalized insights from the live Gemini DSA tutor."
    };
  }
  return {};
}

// Listen (only if run directly, not through Vercel serverless loader)
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running in development at http://localhost:${PORT}`);
  });
}

module.exports = app;
