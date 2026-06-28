// Frontend Logic & State Management for AlgoMentor AI

// Curriculum configuration in order of learning roadmap
const dsaTopics = [
  'Arrays',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Trees',
  'Graphs',
  'Dynamic Programming',
  'Greedy Algorithms',
  'Divide and Conquer',
  'Dijkstra Algorithm'
];

// App State
let state = {
  activeTopic: 'Arrays',
  activeMode: 'chat', // 'chat', 'practice', 'quiz', 'review'
  
  // Persistent Progress (saved in localStorage)
  completedTopics: {}, // { 'Arrays': true }
  topicDifficulties: {}, // { 'Arrays': 'Easy' }
  quizScores: {}, // { 'Arrays': [100, 0, 100] } (individual question outcomes)
  studiedTopics: new Set(),
  quizPerformance: { correct: 0, total: 0 },
  problemsAttempted: [],
  mistakesLog: [], // ['Mistake details']

  // Study Session Memory (resets at the end of each session)
  sessionHistory: {
    topics: [],
    quizzesTaken: 0,
    quizzesCorrect: 0,
    problems: [],
    mistakes: []
  },

  // Active Context States
  chatHistory: [], // [{role: 'user', content: '...'}, {role: 'assistant', content: '...'}]
  activeQuizQuestion: null,
  activePracticeProblem: null,
  
  // Consecutive answer tracking for adaptive difficulty
  consecutiveCorrect: 0,
  consecutiveIncorrect: 0
};

// DOM Elements
let el = {};

document.addEventListener('DOMContentLoaded', () => {
  queryDOMElements();
  initApp();
});

function queryDOMElements() {
  el.topicsContainer = document.getElementById('topics-list-container');
  el.activeTopicTitle = document.getElementById('active-topic-title');
  el.tabsContainer = document.getElementById('workspace-tabs');
  el.chatMessages = document.getElementById('chat-messages-box');
  el.chatForm = document.getElementById('chat-form');
  el.chatInput = document.getElementById('chat-message-input');
  el.chatInputBar = document.getElementById('chat-input-bar');
  el.demoWarning = document.getElementById('demo-warning-banner');
  el.demoWarningText = document.getElementById('demo-banner-text');
  
  // Practice Pane elements
  el.panePractice = document.getElementById('pane-practice');
  el.btnGeneratePractice = document.getElementById('btn-generate-practice');
  el.practiceDiffSelect = document.getElementById('practice-diff-select');
  el.practiceProblemDesc = document.getElementById('practice-problem-desc');
  el.practiceCodingArea = document.getElementById('practice-coding-area');
  el.practiceCodeInput = document.getElementById('practice-code-input');
  el.btnPracticeSubmit = document.getElementById('btn-practice-submit');
  el.btnPracticeHint = document.getElementById('btn-practice-hint');
  el.btnPracticeReset = document.getElementById('btn-practice-reset');
  
  // Quiz Pane elements
  el.paneQuiz = document.getElementById('pane-quiz');
  el.btnStartQuiz = document.getElementById('btn-start-quiz');
  el.quizQuestionBox = document.getElementById('quiz-question-box');
  
  // Code Review Pane elements
  el.paneReview = document.getElementById('pane-review');
  el.reviewProblemDesc = document.getElementById('review-problem-desc');
  el.reviewCodeInput = document.getElementById('review-code-input');
  el.btnRunReview = document.getElementById('btn-run-review');
  el.reviewResults = document.getElementById('review-results-container');
  el.reviewTime = document.getElementById('review-time-complexity');
  el.reviewSpace = document.getElementById('review-space-complexity');
  el.reviewBugs = document.getElementById('review-bugs-text');
  el.reviewOptimizations = document.getElementById('review-optimizations-text');
  el.reviewSummary = document.getElementById('review-summary-text');
  el.reviewCodeOutput = document.getElementById('review-code-output');
  el.btnCopyReviewCode = document.getElementById('btn-copy-review-code');

  // Sidebar widgets & Session Actions
  el.dashCompleted = document.getElementById('dash-completed');
  el.dashDifficulty = document.getElementById('dash-difficulty');
  el.dashQuizScore = document.getElementById('dash-quiz-score');
  el.roadmapNextTopic = document.getElementById('roadmap-next-topic');
  el.btnJumpRoadmap = document.getElementById('btn-jump-roadmap');
  el.btnEndSession = document.getElementById('btn-end-session');
  el.btnResetProgress = document.getElementById('btn-reset-progress');
  
  // Modal Elements
  el.summaryModal = document.getElementById('summary-modal');
  el.modalSummaryContent = document.getElementById('modal-summary-content');
  el.btnCloseModal = document.getElementById('btn-close-modal');
  el.btnModalCloseAction = document.getElementById('btn-modal-close-action');
}

function initApp() {
  loadProgress();
  populateTopicsList();
  updateDashboard();
  setupEventListeners();
  
  // Initialize with welcome message on active topic
  selectTopic(state.activeTopic, true);
}

// ----------------------------------------------------
// STATE PERSISTENCE
// ----------------------------------------------------
function loadProgress() {
  const saved = localStorage.getItem('algomentor_progress');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state.completedTopics = parsed.completedTopics || {};
      state.topicDifficulties = parsed.topicDifficulties || {};
      state.quizScores = parsed.quizScores || {};
      state.studiedTopics = new Set(parsed.studiedTopics || []);
      state.quizPerformance = parsed.quizPerformance || { correct: 0, total: 0 };
      state.problemsAttempted = parsed.problemsAttempted || [];
      state.mistakesLog = parsed.mistakesLog || [];
    } catch (e) {
      console.error("Failed to load local progress:", e);
    }
  }
  
  // Set defaults for topic difficulties if missing
  dsaTopics.forEach(topic => {
    if (!state.topicDifficulties[topic]) {
      state.topicDifficulties[topic] = 'Easy';
    }
  });
}

function saveProgress() {
  const progressData = {
    completedTopics: state.completedTopics,
    topicDifficulties: state.topicDifficulties,
    quizScores: state.quizScores,
    studiedTopics: Array.from(state.studiedTopics),
    quizPerformance: state.quizPerformance,
    problemsAttempted: state.problemsAttempted,
    mistakesLog: state.mistakesLog
  };
  localStorage.setItem('algomentor_progress', JSON.stringify(progressData));
  updateDashboard();
}

function resetProgress() {
  if (confirm("Are you sure you want to clear all learning progress? This resets all stats, completed topics, difficulties, and scores.")) {
    localStorage.removeItem('algomentor_progress');
    state.completedTopics = {};
    state.topicDifficulties = {};
    state.quizScores = {};
    state.studiedTopics = new Set();
    state.quizPerformance = { correct: 0, total: 0 };
    state.problemsAttempted = [];
    state.mistakesLog = [];
    
    // Set default difficulties
    dsaTopics.forEach(t => state.topicDifficulties[t] = 'Easy');
    
    // Clear session
    resetSessionHistory();
    
    populateTopicsList();
    updateDashboard();
    selectTopic('Arrays', true);
  }
}

function resetSessionHistory() {
  state.sessionHistory = {
    topics: [],
    quizzesTaken: 0,
    quizzesCorrect: 0,
    problems: [],
    mistakes: []
  };
}

// ----------------------------------------------------
// UI RENDERING & BUILD CURRICULUM
// ----------------------------------------------------
function populateTopicsList() {
  el.topicsContainer.innerHTML = dsaTopics.map(topic => {
    const isActive = topic === state.activeTopic ? 'active' : '';
    const isCompleted = state.completedTopics[topic] ? 'completed' : '';
    return `
      <div class="topic-item ${isActive} ${isCompleted}" data-topic="${topic}">
        <span>${topic}</span>
        <span class="topic-check-badge">✓</span>
      </div>
    `;
  }).join('');
  
  // Bind click handlers
  document.querySelectorAll('.topic-item').forEach(item => {
    item.addEventListener('click', () => {
      const topic = item.getAttribute('data-topic');
      selectTopic(topic);
    });
  });
}

function selectTopic(topic, isInitialLoad = false) {
  state.activeTopic = topic;
  el.activeTopicTitle.innerText = topic;
  
  // Update highlights in navigation
  document.querySelectorAll('.topic-item').forEach(item => {
    const itemTopic = item.getAttribute('data-topic');
    if (itemTopic === topic) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Track session studied topics
  if (!state.sessionHistory.topics.includes(topic)) {
    state.sessionHistory.topics.push(topic);
  }
  state.studiedTopics.add(topic);
  saveProgress();

  // Reset tab active states & view placeholders
  resetPanesForNewTopic();

  // Send initial chat prompt explaining the topic
  if (isInitialLoad) {
    addMessage('assistant', `Welcome to **AlgoMentor AI**! I am your personal DSA Tutor Agent. 

We are starting with **${topic}** (${state.topicDifficulties[topic]} Level).
Click on any tabs above to start Chatting, solve Coding challenges, or take a Quiz.

How would you like to begin?`);
  } else {
    // Automatically trigger chat introduction to the topic
    triggerTopicIntroduction(topic);
  }
}

function resetPanesForNewTopic() {
  // Clear quiz pane
  el.quizQuestionBox.innerHTML = `
    <div class="pane-placeholder">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
      </svg>
      <h3>DSA MCQ Assessment</h3>
      <p>Test your conceptual understanding of <strong>${state.activeTopic}</strong>. The questions adapt dynamically to your responses.</p>
      <button class="btn btn-primary" id="btn-start-quiz">Start Topic Quiz</button>
    </div>
  `;
  document.getElementById('btn-start-quiz').addEventListener('click', startQuiz);

  // Clear practice pane
  el.practiceProblemDesc.innerHTML = `
    <div class="pane-placeholder">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
      </svg>
      <h3>Ready to Practice?</h3>
      <p>Generate a coding problem about <strong>${state.activeTopic}</strong> tailored to your current level.</p>
      <div class="practice-setup">
        <select id="practice-diff-select" class="form-input text-center">
          <option value="Easy" ${state.topicDifficulties[state.activeTopic] === 'Easy' ? 'selected' : ''}>Easy</option>
          <option value="Medium" ${state.topicDifficulties[state.activeTopic] === 'Medium' ? 'selected' : ''}>Medium</option>
          <option value="Hard" ${state.topicDifficulties[state.activeTopic] === 'Hard' ? 'selected' : ''}>Hard</option>
        </select>
        <button class="btn btn-primary" id="btn-generate-practice">Generate Coding Problem</button>
      </div>
    </div>
  `;
  el.practiceCodingArea.classList.add('hidden');
  document.getElementById('btn-generate-practice').addEventListener('click', generatePracticeProblem);
  el.practiceDiffSelect = document.getElementById('practice-diff-select');

  // Clear review pane
  el.reviewResults.classList.add('hidden');
  el.reviewCodeInput.value = '';
  el.reviewProblemDesc.value = '';

  // Reset consecutive correct/incorrect metrics
  state.consecutiveCorrect = 0;
  state.consecutiveIncorrect = 0;
}

// ----------------------------------------------------
// DASHBOARD & ROADMAP UPDATE
// ----------------------------------------------------
function updateDashboard() {
  const completedCount = dsaTopics.filter(t => state.completedTopics[t]).length;
  el.dashCompleted.innerText = `${completedCount}/10`;
  
  const currentDiff = state.topicDifficulties[state.activeTopic] || 'Easy';
  el.dashDifficulty.innerText = currentDiff;
  
  // Calculate average quiz score
  let totalScoreSum = 0;
  let totalQuestionsCount = 0;
  dsaTopics.forEach(topic => {
    const scores = state.quizScores[topic] || [];
    if (scores.length > 0) {
      totalScoreSum += scores.reduce((sum, val) => sum + val, 0);
      totalQuestionsCount += scores.length;
    }
  });
  
  const avgQuiz = totalQuestionsCount > 0 ? Math.round(totalScoreSum / totalQuestionsCount) : 0;
  el.dashQuizScore.innerText = `${avgQuiz}%`;
  
  updateRoadmapUI();
  updateMemoryUI();
}

function getRecommendedTopic() {
  for (let i = 0; i < dsaTopics.length; i++) {
    const topic = dsaTopics[i];
    if (!state.completedTopics[topic]) {
      return topic;
    }
  }
  return "All completed!";
}

function updateRoadmapUI() {
  const next = getRecommendedTopic();
  if (next === "All completed!") {
    el.roadmapNextTopic.innerText = "🎉 All Topics Complete!";
    el.btnJumpRoadmap.style.display = "none";
  } else {
    el.roadmapNextTopic.innerText = next;
    el.btnJumpRoadmap.style.display = "inline-block";
  }
}

function updateMemoryUI() {
  const strongList = document.getElementById('strong-topics-list');
  const weakList = document.getElementById('weak-topics-list');
  
  let strongs = [];
  let weaks = [];
  
  dsaTopics.forEach(topic => {
    const scores = state.quizScores[topic] || [];
    const avgScore = scores.length > 0 ? (scores.reduce((a,b) => a+b, 0) / scores.length) : null;
    
    // Check if user has errors logged for this topic
    const hasMistakes = state.mistakesLog.some(m => m.toLowerCase().includes(topic.toLowerCase()));
    
    if (avgScore !== null && avgScore >= 75) {
      strongs.push(topic);
    } else if (state.completedTopics[topic] && avgScore === null) {
      strongs.push(topic);
    }
    
    if ((avgScore !== null && avgScore < 50) || (hasMistakes && !strongs.includes(topic))) {
      weaks.push(topic);
    }
  });
  
  // Render Strong Areas
  if (strongs.length === 0) {
    strongList.innerHTML = '<span class="text-muted">None yet</span>';
  } else {
    strongList.innerHTML = strongs.map(t => `<span class="mem-badge strong-badge">${t}</span>`).join('');
  }
  
  // Render Weak Areas (Needs Practice)
  if (weaks.length === 0) {
    // If no explicit weak areas yet, show first incomplete topics as suggestion
    const notCompleted = dsaTopics.filter(t => !state.completedTopics[t]).slice(0, 2);
    if (notCompleted.length > 0) {
      weakList.innerHTML = notCompleted.map(t => `<span class="mem-badge weak-badge">${t}</span>`).join('');
    } else {
      weakList.innerHTML = '<span class="text-muted">None yet</span>';
    }
  } else {
    weakList.innerHTML = weaks.map(t => `<span class="mem-badge weak-badge">${t}</span>`).join('');
  }
}

// ----------------------------------------------------
// TABS NAVIGATION CONTROLLER
// ----------------------------------------------------
function setupEventListeners() {
  // Tabs click handler
  el.tabsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    
    const tabName = btn.getAttribute('data-tab');
    switchTab(tabName);
  });

  // Chat send message handlers
  el.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    submitChatMessage();
  });

  el.chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      el.chatForm.dispatchEvent(new Event('submit'));
    }
  });

  // Quick Prompt Tags
  document.querySelectorAll('.prompt-tag').forEach(tag => {
    tag.addEventListener('click', () => {
      const promptText = tag.getAttribute('data-prompt');
      el.chatInput.value = promptText;
      el.chatForm.dispatchEvent(new Event('submit'));
    });
  });

  // Practice Actions
  el.btnPracticeReset.addEventListener('click', () => {
    if (state.activePracticeProblem && confirm("Reset code editor to starter template?")) {
      el.practiceCodeInput.value = state.activePracticeProblem.starterCode;
    }
  });

  el.btnPracticeHint.addEventListener('click', requestPracticeHint);
  el.btnPracticeSubmit.addEventListener('click', submitPracticeCodeForReview);

  // Direct Review Run
  el.btnRunReview.addEventListener('click', runDirectCodeReview);

  // Jump to next roadmap topic
  el.btnJumpRoadmap.addEventListener('click', () => {
    const next = getRecommendedTopic();
    if (next && next !== "All completed!") {
      selectTopic(next);
      switchTab('chat');
    }
  });

  // End Study Session actions
  el.btnEndSession.addEventListener('click', openSessionSummary);
  el.btnCloseModal.addEventListener('click', () => el.summaryModal.classList.add('hidden'));
  el.btnModalCloseAction.addEventListener('click', () => {
    el.summaryModal.classList.add('hidden');
    resetSessionHistory();
  });
  
  // Reset Progress action
  el.btnResetProgress.addEventListener('click', resetProgress);
  
  // Clipboard action
  el.btnCopyReviewCode.addEventListener('click', () => {
    window.copyToClipboard(el.btnCopyReviewCode);
  });
}

function switchTab(tabName) {
  state.activeMode = tabName;
  
  // Update Tab buttons styling
  document.querySelectorAll('.tab-btn').forEach(btn => {
    if (btn.getAttribute('data-tab') === tabName) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Switch display views
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.remove('active');
  });
  
  const targetPane = document.getElementById(`pane-${tabName}`);
  if (targetPane) targetPane.classList.add('active');

  // Toggle chat bottom input area
  if (tabName === 'chat') {
    el.chatInputBar.classList.remove('hidden');
  } else {
    el.chatInputBar.classList.add('hidden');
  }
}

// ----------------------------------------------------
// TUTOR CHAT MODULE
// ----------------------------------------------------
function triggerTopicIntroduction(topic) {
  state.chatHistory = [];
  el.chatMessages.innerHTML = '';
  
  addMessage('assistant', `Welcome to the unit on **${topic}**! 

I'm ready to explain this topic. Ask me any conceptual question, request visual diagrams, or type in a DSA problem you want to explore.

Alternatively, you can test your skills with a **Practice Problem** or take a **Concept Quiz** using the tabs above.`);
}

function addMessage(role, content) {
  state.chatHistory.push({ role, content });
  
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${role}`;
  
  const senderName = role === 'assistant' ? 'AlgoMentor AI' : 'Student';
  msgDiv.innerHTML = `
    <div class="msg-sender">${senderName}</div>
    <div class="msg-content">${parseMarkdown(content)}</div>
  `;
  
  el.chatMessages.appendChild(msgDiv);
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function showTypingIndicator() {
  const indicator = document.createElement('div');
  indicator.className = 'message assistant';
  indicator.id = 'typing-indicator';
  indicator.innerHTML = `
    <div class="msg-sender">AlgoMentor AI</div>
    <div class="msg-content typing-bubble">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  el.chatMessages.appendChild(indicator);
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function removeTypingIndicator() {
  const ind = document.getElementById('typing-indicator');
  if (ind) ind.remove();
}

async function submitChatMessage() {
  const text = el.chatInput.value.trim();
  if (!text) return;

  addMessage('user', text);
  el.chatInput.value = '';
  
  showTypingIndicator();
  
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: state.chatHistory,
        topic: state.activeTopic,
        difficulty: state.topicDifficulties[state.activeTopic]
      })
    });
    
    const data = await response.json();
    removeTypingIndicator();
    
    if (data.isDemoMode) {
      showDemoWarning(data.message);
      addMessage('assistant', data.demoData.content);
    } else if (data.content) {
      hideDemoWarning();
      addMessage('assistant', data.content);
    } else {
      addMessage('assistant', "⚠️ System Error: Unable to fetch tutor response.");
    }
  } catch (err) {
    removeTypingIndicator();
    console.error("Chat API error:", err);
    addMessage('assistant', "⚠️ Connection Error: Failed to talk to AlgoMentor backend.");
  }
}

// ----------------------------------------------------
// INTERACTIVE MCQ QUIZ MODULE (ADAPTIVE DIFFICULTY)
// ----------------------------------------------------
async function startQuiz() {
  const topic = state.activeTopic;
  const diff = state.topicDifficulties[topic] || 'Easy';
  
  el.quizQuestionBox.innerHTML = `
    <div class="loader-spinner"></div>
    <p class="text-center" style="margin-top: 1rem;">Generating adaptive ${diff} quiz question for ${topic}...</p>
  `;
  
  try {
    const response = await fetch('/api/quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, difficulty: diff })
    });
    
    const data = await response.json();
    let questionData = data;
    
    if (data.isDemoMode) {
      showDemoWarning(data.message);
      questionData = data.demoData;
    } else {
      hideDemoWarning();
    }
    
    renderQuizQuestion(questionData);
  } catch (err) {
    console.error("Quiz API error:", err);
    el.quizQuestionBox.innerHTML = `
      <div class="pane-placeholder">
        <p class="text-center text-danger">⚠️ Connection failed. Could not load quiz question.</p>
        <button class="btn btn-primary" id="btn-start-quiz">Retry</button>
      </div>
    `;
    document.getElementById('btn-start-quiz').addEventListener('click', startQuiz);
  }
}

function renderQuizQuestion(q) {
  state.activeQuizQuestion = q;
  
  // Increment session quizzes counter
  state.sessionHistory.quizzesTaken++;
  
  el.quizQuestionBox.innerHTML = `
    <div class="quiz-card">
      <div class="quiz-meta">
        <span>Topic: <strong>${state.activeTopic}</strong></span>
        <span>Difficulty: <strong id="quiz-diff-badge">${state.topicDifficulties[state.activeTopic]}</strong></span>
      </div>
      
      <div class="quiz-question">${parseMarkdown(q.question)}</div>
      
      <div class="quiz-options">
        ${q.options.map((opt, i) => `
          <button class="quiz-option-btn" data-index="${i}">${opt}</button>
        `).join('')}
      </div>
      
      <div class="quiz-feedback hidden" id="quiz-feedback-box">
        <div class="feedback-verdict" id="quiz-feedback-verdict"></div>
        <div class="feedback-explain" id="quiz-feedback-explain"></div>
      </div>
      
      <button class="btn btn-primary hidden" id="btn-quiz-next">Next Question</button>
    </div>
  `;
  
  // Attach listeners to quiz choices
  const optionBtns = el.quizQuestionBox.querySelectorAll('.quiz-option-btn');
  optionBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      evaluateQuizAnswer(e.target, optionBtns);
    });
  });
}

function evaluateQuizAnswer(selectedBtn, allBtns) {
  const q = state.activeQuizQuestion;
  const answer = selectedBtn.innerText.trim();
  const correct = q.correctAnswer.trim();
  const isCorrect = answer === correct;

  // Disable all buttons
  allBtns.forEach(btn => {
    btn.disabled = true;
    if (btn.innerText.trim() === correct) {
      btn.classList.add('correct');
    }
  });

  const feedbackBox = document.getElementById('quiz-feedback-box');
  const verdict = document.getElementById('quiz-feedback-verdict');
  const explain = document.getElementById('quiz-feedback-explain');
  const nextBtn = document.getElementById('btn-quiz-next');

  // Push score record (100% or 0%) to track averages continuously
  if (!state.quizScores[state.activeTopic]) {
    state.quizScores[state.activeTopic] = [];
  }

  if (isCorrect) {
    selectedBtn.classList.add('correct');
    verdict.className = "feedback-verdict verdict-correct";
    verdict.innerText = "✓ Correct Answer!";
    
    state.quizScores[state.activeTopic].push(100);
    state.quizPerformance.correct++;
    state.sessionHistory.quizzesCorrect++;
    
    // Adaptive difficulty streak checks (Upgrade)
    state.consecutiveCorrect++;
    state.consecutiveIncorrect = 0;
    
    handleAdaptiveUpgrade();
  } else {
    selectedBtn.classList.add('incorrect');
    verdict.className = "feedback-verdict verdict-incorrect";
    verdict.innerText = "✗ Incorrect Answer";
    
    state.quizScores[state.activeTopic].push(0);
    state.quizPerformance.total++; // count in totals
    
    // Log mistake
    const mistakeMsg = `Mistake in quiz [${state.activeTopic}]: Q: "${q.question}" -> User selected "${answer}" (Correct: "${correct}")`;
    state.mistakesLog.push(mistakeMsg);
    state.sessionHistory.mistakes.push(`MCQ Error: "${q.question.substring(0, 50)}..."`);
    
    // Adaptive difficulty streak checks (Downgrade)
    state.consecutiveIncorrect++;
    state.consecutiveCorrect = 0;
    
    handleAdaptiveDowngrade();
  }

  explain.innerHTML = parseMarkdown(q.explanation);
  feedbackBox.classList.remove('hidden');
  nextBtn.classList.remove('hidden');
  
  saveProgress();

  nextBtn.addEventListener('click', startQuiz);
}

// Adaptive Difficulty Logic
function handleAdaptiveUpgrade() {
  const topic = state.activeTopic;
  const currentDiff = state.topicDifficulties[topic];
  
  if (state.consecutiveCorrect >= 2) {
    state.consecutiveCorrect = 0; // reset
    
    if (currentDiff === 'Easy') {
      state.topicDifficulties[topic] = 'Medium';
      notifyDifficultyChange('upgraded', 'Medium');
    } else if (currentDiff === 'Medium') {
      state.topicDifficulties[topic] = 'Hard';
      notifyDifficultyChange('upgraded', 'Hard');
    } else if (currentDiff === 'Hard') {
      // User is mastering hard, let's mark the topic completed!
      if (!state.completedTopics[topic]) {
        state.completedTopics[topic] = true;
        notifyTopicCompletion(topic);
      }
    }
  }
}

function handleAdaptiveDowngrade() {
  const topic = state.activeTopic;
  const currentDiff = state.topicDifficulties[topic];
  
  if (state.consecutiveIncorrect >= 2) {
    state.consecutiveIncorrect = 0; // reset
    
    if (currentDiff === 'Hard') {
      state.topicDifficulties[topic] = 'Medium';
      notifyDifficultyChange('downgraded', 'Medium');
    } else if (currentDiff === 'Medium') {
      state.topicDifficulties[topic] = 'Easy';
      notifyDifficultyChange('downgraded', 'Easy');
    }
  }
}

function notifyDifficultyChange(direction, newLevel) {
  // Show a non-blocking UI modal or visual text in the active quiz card
  const toast = document.createElement('div');
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.right = '20px';
  toast.style.background = direction === 'upgraded' ? 'var(--accent-secondary)' : '#e11d48';
  toast.style.color = '#fff';
  toast.style.padding = '0.75rem 1.25rem';
  toast.style.borderRadius = '8px';
  toast.style.boxShadow = 'var(--shadow-md)';
  toast.style.zIndex = '1000';
  toast.style.fontSize = '0.8rem';
  toast.style.fontWeight = 'bold';
  
  if (direction === 'upgraded') {
    toast.innerText = `🚀 Streak! Adaptive Tutor upgraded difficulty to ${newLevel}!`;
  } else {
    toast.innerText = `💡 Concept Refresher: Difficulty adjusted down to ${newLevel}.`;
  }
  
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function notifyTopicCompletion(topic) {
  populateTopicsList();
  
  const toast = document.createElement('div');
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.right = '20px';
  toast.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
  toast.style.color = '#fff';
  toast.style.padding = '0.9rem 1.5rem';
  toast.style.borderRadius = '10px';
  toast.style.boxShadow = 'var(--shadow-md)';
  toast.style.zIndex = '1000';
  toast.style.fontSize = '0.85rem';
  toast.style.fontWeight = 'bold';
  toast.innerText = `🏆 Completed! You mastered Hard level questions for ${topic}!`;
  
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

// ----------------------------------------------------
// CODING PRACTICE CHALLENGES MODULE
// ----------------------------------------------------
async function generatePracticeProblem() {
  const topic = state.activeTopic;
  const diff = el.practiceDiffSelect ? el.practiceDiffSelect.value : 'Easy';
  
  el.practiceProblemDesc.innerHTML = `
    <div class="loader-spinner"></div>
    <p class="text-center" style="margin-top: 1rem;">Generating custom coding challenge on ${topic} (${diff})...</p>
  `;
  
  try {
    const response = await fetch('/api/practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, difficulty: diff })
    });
    
    const data = await response.json();
    let challengeData = data;
    
    if (data.isDemoMode) {
      showDemoWarning(data.message);
      challengeData = data.demoData;
    } else {
      hideDemoWarning();
    }
    
    renderPracticeProblem(challengeData);
  } catch (err) {
    console.error("Practice API error:", err);
    el.practiceProblemDesc.innerHTML = `
      <div class="pane-placeholder">
        <p class="text-center text-danger">⚠️ Connection failed. Could not generate coding problem.</p>
        <button class="btn btn-primary" id="btn-generate-practice">Retry</button>
      </div>
    `;
    document.getElementById('btn-generate-practice').addEventListener('click', generatePracticeProblem);
  }
}

function renderPracticeProblem(prob) {
  state.activePracticeProblem = prob;
  
  // Render instructions column
  el.practiceProblemDesc.innerHTML = `
    <div class="prob-header">
      <div class="prob-title">${prob.title}</div>
      <span class="badge ${prob.difficulty.toLowerCase()}">${prob.difficulty}</span>
    </div>
    
    <div class="prob-subtitle">Description</div>
    <div class="prob-body">${parseMarkdown(prob.description)}</div>
    
    <div class="prob-subtitle">Examples</div>
    ${prob.examples.map((ex, i) => `
      <div class="prob-example-box">
        <span><strong class="ex-lbl">Example ${i+1} Input:</strong> ${ex.input}</span>
        <span><strong class="ex-lbl">Example ${i+1} Output:</strong> ${ex.output}</span>
      </div>
    `).join('')}
    
    <div class="prob-subtitle">Constraints</div>
    <ul class="prob-constraints-list">
      ${prob.constraints.map(cons => `<li>${cons}</li>`).join('')}
    </ul>
    
    <div class="prob-hint-box hidden" id="hint-display-box"></div>
  `;
  
  // Render Editor column
  el.practiceCodeInput.value = prob.starterCode;
  el.practiceCodingArea.classList.remove('hidden');
}

async function requestPracticeHint() {
  if (!state.activePracticeProblem) return;
  
  const hintBtn = el.btnPracticeHint;
  hintBtn.disabled = true;
  hintBtn.innerText = "Requesting Hint...";

  // Route hint request to Tutor Chat as requested
  const textQuery = `I am solving the practice coding challenge "${state.activePracticeProblem.title}" on the topic "${state.activeTopic}".
The problem description is: "${state.activePracticeProblem.description}".
Please give me a subtle hint or conceptual guide to solve this, without writing the full solution code.`;

  switchTab('chat');
  addMessage('user', "Can you give me a hint for the coding challenge?");
  showTypingIndicator();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: textQuery }],
        topic: state.activeTopic,
        difficulty: state.activePracticeProblem.difficulty
      })
    });
    
    const data = await response.json();
    removeTypingIndicator();
    hintBtn.disabled = false;
    hintBtn.innerText = "Need a Hint?";

    if (data.isDemoMode) {
      showDemoWarning(data.message);
      addMessage('assistant', `💡 Hint: ${data.demoData.content.substring(0, 150)}... [Demo mode hint]`);
    } else if (data.content) {
      addMessage('assistant', data.content);
    }
  } catch (err) {
    removeTypingIndicator();
    hintBtn.disabled = false;
    hintBtn.innerText = "Need a Hint?";
    console.error("Practice Hint error:", err);
    addMessage('assistant', "⚠️ Connection Error: Failed to obtain a hint from tutor.");
  }
}

function submitPracticeCodeForReview() {
  const code = el.practiceCodeInput.value.trim();
  if (!code) return;
  
  // Populate the Direct Code Reviewer inputs
  el.reviewCodeInput.value = code;
  el.reviewProblemDesc.value = `Problem: ${state.activePracticeProblem.title}\n\nDescription: ${state.activePracticeProblem.description}`;
  
  // Log problem attempted
  if (!state.problemsAttempted.includes(state.activePracticeProblem.title)) {
    state.problemsAttempted.push(state.activePracticeProblem.title);
  }
  if (!state.sessionHistory.problems.includes(state.activePracticeProblem.title)) {
    state.sessionHistory.problems.push(state.activePracticeProblem.title);
  }

  // Switch to review tab
  switchTab('review');
  
  // Execute the review automatically!
  runDirectCodeReview();
}

// ----------------------------------------------------
// AUTOMATED CODE REVIEWER MODULE
// ----------------------------------------------------
async function runDirectCodeReview() {
  const code = el.reviewCodeInput.value.trim();
  const desc = el.reviewProblemDesc.value.trim();
  
  if (!code) {
    alert("Please write or paste code to review.");
    return;
  }

  // Show review container in active mode
  el.reviewResults.classList.remove('hidden');
  
  el.reviewTime.innerText = "Analyzing...";
  el.reviewSpace.innerText = "Analyzing...";
  el.reviewBugs.innerText = "Running static evaluation...";
  el.reviewOptimizations.innerText = "Analyzing complexity curves...";
  el.reviewSummary.innerText = "Tutor compiles analysis...";
  el.reviewCodeOutput.innerText = "// Refactoring compiler starting...";

  try {
    const response = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        problemDescription: desc,
        topic: state.activeTopic
      })
    });
    
    const data = await response.json();
    let reviewData = data;
    
    if (data.isDemoMode) {
      showDemoWarning(data.message);
      reviewData = data.demoData;
    } else {
      hideDemoWarning();
    }

    renderCodeReviewResults(reviewData);
  } catch (err) {
    console.error("Code Review API error:", err);
    el.reviewResults.classList.add('hidden');
    alert("⚠️ Connection failed. Could not analyze code.");
  }
}

function renderCodeReviewResults(rev) {
  el.reviewTime.innerText = rev.timeComplexity || "N/A";
  el.reviewSpace.innerText = rev.spaceComplexity || "N/A";
  el.reviewBugs.innerHTML = parseMarkdown(rev.bugs);
  el.reviewOptimizations.innerHTML = parseMarkdown(rev.optimizations);
  el.reviewSummary.innerHTML = parseMarkdown(rev.reviewText);
  el.reviewCodeOutput.innerHTML = highlightCode(rev.refactoredCode, 'javascript');
  
  // If bugs are logged or user code had slow time complexity, log a mistake for tutor summary
  if (rev.bugs && rev.bugs.toLowerCase() !== 'none') {
    state.sessionHistory.mistakes.push(`Coding review details: ${rev.bugs.substring(0, 60)}...`);
    state.mistakesLog.push(`Bug in code for [${state.activeTopic}]: ${rev.bugs}`);
    saveProgress();
  }
}

// ----------------------------------------------------
// SESSION SUMMARY & OVERLAYS MODULE
// ----------------------------------------------------
async function openSessionSummary() {
  el.summaryModal.classList.remove('hidden');
  el.modalSummaryContent.innerHTML = `
    <div class="loader-spinner"></div>
    <p class="text-center" style="margin-top: 1rem;">Analyzing session telemetry logs...</p>
  `;
  
  try {
    const response = await fetch('/api/session-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionHistory: state.sessionHistory,
        progress: {
          completedTopics: state.completedTopics,
          topicDifficulties: state.topicDifficulties,
          totalQuestionsCorrect: state.quizPerformance.correct,
          totalProblemsAttempted: state.problemsAttempted.length
        }
      })
    });
    
    const data = await response.json();
    let summaryData = data;
    
    if (data.isDemoMode) {
      showDemoWarning(data.message);
      summaryData = data.demoData;
    } else {
      hideDemoWarning();
    }
    
    renderSessionSummary(summaryData);
  } catch (err) {
    console.error("Session summary error:", err);
    el.modalSummaryContent.innerHTML = `
      <p class="text-center text-danger">⚠️ Connection failed. Could not compile session summary.</p>
    `;
  }
}

function renderSessionSummary(sum) {
  const topicsLearned = sum.topicsLearned && sum.topicsLearned.length > 0
    ? sum.topicsLearned.map(t => `<li>${t}</li>`).join('')
    : `<li>No new topics finalized. Browse topics in the curriculum!</li>`;
    
  const mistakesMade = sum.mistakesMade && sum.mistakesMade.length > 0
    ? sum.mistakesMade.map(m => `<li>${m}</li>`).join('')
    : `<li>Excellent! No mistakes logged this session.</li>`;

  el.modalSummaryContent.innerHTML = `
    <div class="summary-stat-box">
      <div class="sum-metric">
        <span class="sum-lbl">Session Quizzes Correct</span>
        <span class="sum-val">${state.sessionHistory.quizzesCorrect}/${state.sessionHistory.quizzesTaken}</span>
      </div>
      <div class="sum-metric">
        <span class="sum-lbl">Session Coding Problems</span>
        <span class="sum-val">${state.sessionHistory.problems.length}</span>
      </div>
    </div>
    
    <div>
      <h3>Topics Learned</h3>
      <ul class="summary-list">${topicsLearned}</ul>
    </div>
    
    <div>
      <h3>Mistakes & Struggles</h3>
      <ul class="summary-list">${mistakesMade}</ul>
    </div>
    
    <div>
      <h3>Roadmap Recommendation</h3>
      <p style="font-size: 0.85rem; color: var(--text-secondary);">
        Next recommended topic is <strong>${sum.suggestedNextTopic || getRecommendedTopic()}</strong>.
      </p>
    </div>

    <div>
      <h3>Tutor Guidance</h3>
      <p class="feedback-quote">"${sum.encouragingFeedback || 'Keep up the amazing effort! Consistent practice is the secret to mastering algorithms.'}"</p>
    </div>
  `;
}

// ----------------------------------------------------
// DEMO/WARNING BANNERS
// ----------------------------------------------------
function showDemoWarning(message) {
  el.demoWarning.classList.remove('hidden');
  el.demoWarningText.innerText = message;
}

function hideDemoWarning() {
  el.demoWarning.classList.add('hidden');
}

// ----------------------------------------------------
// CUSTOM REGEX MARKDOWN PARSER
// ----------------------------------------------------
function parseMarkdown(text) {
  if (!text) return "";
  
  // Escape HTML to prevent injection
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  
  // Code blocks: ```javascript ... ```
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  html = html.replace(codeBlockRegex, (match, lang, code) => {
    const formattedCode = highlightCode(code.trim(), lang);
    return `<div class="code-block-container" style="position: relative;">
      <div class="code-block-header">
        <span>${lang.toUpperCase() || 'CODE'}</span>
        <button onclick="window.copyToClipboard(this)">Copy</button>
      </div>
      <pre class="has-header"><code>${formattedCode}</code></pre>
    </div>`;
  });
  
  // Inline code: `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  
  // Bold: **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  
  // Paragraph parser (split tables and separate list items)
  const lines = html.split('\n');
  let inTable = false;
  let tableHtml = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      if (!inTable) {
        inTable = true;
        tableHtml = '<table>';
      }
      
      // Separator line like |---|---|
      if (line.match(/^\|[\s-|-]*\|$/)) {
        continue;
      }
      
      const cells = line.split('|').slice(1, -1).map(c => c.trim());
      const cellTag = tableHtml.includes('<thead>') ? 'td' : 'th';
      
      let rowHtml = '<tr>';
      cells.forEach(cell => {
        rowHtml += `<${cellTag}>${cell}</${cellTag}>`;
      });
      rowHtml += '</tr>';
      
      if (cellTag === 'th') {
        tableHtml += `<thead>${rowHtml}</thead><tbody>`;
      } else {
        tableHtml += rowHtml;
      }
      lines[i] = ''; // clear original line
    } else {
      if (inTable) {
        inTable = false;
        tableHtml += '</tbody></table>';
        lines[i - 1] = tableHtml;
        tableHtml = '';
      }
    }
  }
  
  html = lines.join('\n');
  if (inTable) {
    tableHtml += '</tbody></table>';
    html += tableHtml;
  }
  
  // Lists: * item or - item or 1. item
  html = html.replace(/^\s*[-*]\s+(.+)$/gm, '<li>$1</li>');
  html = html.replace(/^\s*\d+\.\s+(.+)$/gm, '<li>$1</li>');
  // Wrap list items in <ul>
  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
  html = html.replace(/<\/ul>\n<ul>/g, ''); // deduplicate list wrappers
  
  // Headers
  html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');
  
  // Convert double newlines to breaks
  html = html.replace(/\n\n/g, '<br><br>');
  html = html.replace(/\n/g, '<br>');
  
  // Clean up tag breaks
  html = html.replace(/<br><div/g, '<div').replace(/<\/div><br>/g, '</div>');
  html = html.replace(/<br><table>/g, '<table>').replace(/<\/table><br>/g, '</table>');
  html = html.replace(/<br><ul>/g, '<ul>').replace(/<\/ul><br>/g, '</ul>');
  html = html.replace(/<br><li>/g, '<li>').replace(/<\/li><br>/g, '</li>');
  html = html.replace(/<br><h2>/g, '<h2>').replace(/<\/h2><br>/g, '</h2>');
  html = html.replace(/<br><h3>/g, '<h3>').replace(/<\/h3><br>/g, '</h3>');
  
  return html;
}

// ----------------------------------------------------
// SYNTAX HIGHLIGHTING COMPILER
// ----------------------------------------------------
function highlightCode(code, lang) {
  // Replace HTML characters
  let text = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Regex rules
  const keywords = /\b(const|let|var|function|class|return|for|while|if|else|new|import|from|def|elif|struct|public|private|int|float|double|char|void|async|await|try|catch|throw|finally)\b/g;
  const types = /\b(Array|List|Map|Set|Queue|Stack|Node|BST|Graph|Object|String|Number|Boolean)\b/g;
  const strings = /(["'`])(.*?)\1/g;
  const comments = /(\/\/.*$|\/\*[\s\S]*?\*\/|#.*$)/gm;
  const numbers = /\b(\d+)\b/g;

  // Highlight matches
  text = text
    .replace(comments, '<span style="color: #6b7280; font-style: italic;">$1</span>')
    .replace(strings, '<span style="color: #f472b6;">$&</span>')
    .replace(keywords, '<span style="color: #a855f7; font-weight: 600;">$1</span>')
    .replace(types, '<span style="color: #06b6d4; font-weight: 500;">$1</span>')
    .replace(numbers, '<span style="color: #fbbf24;">$1</span>');
  
  return text;
}

// Global utility for clipboard support
window.copyToClipboard = function(btn) {
  const container = btn.closest('.code-block-container') || btn.closest('.feedback-card');
  const codeElem = container.querySelector('code');
  if (codeElem) {
    navigator.clipboard.writeText(codeElem.innerText).then(() => {
      const originalText = btn.innerText;
      btn.innerText = "Copied!";
      btn.style.color = "#10b981";
      setTimeout(() => {
        btn.innerText = originalText;
        btn.style.color = "";
      }, 2000);
    }).catch(err => {
      console.error("Copy failed:", err);
    });
  }
};
