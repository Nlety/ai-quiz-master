const DOM = {};
const GameState = { questions: [], currentIndex: 0, score: 0, streak: 0, answered: false };

function initDOM() { DOM.startScreen = document.getElementById('start-screen'); DOM.gameScreen = document.getElementById('game-screen'); DOM.endScreen = document.getElementById('end-screen'); DOM.scoreEl = document.getElementById('score'); DOM.streakEl = document.getElementById('streak'); DOM.currentQ = document.getElementById('current-q'); DOM.totalQ = document.getElementById('total-q'); DOM.progressBar = document.getElementById('progress-bar'); DOM.questionText = document.getElementById('question-text'); DOM.optionsContainer = document.getElementById('options-container'); DOM.resultFeedback = document.getElementById('result-feedback'); DOM.resultIcon = document.getElementById('result-icon'); DOM.resultText = document.getElementById('result-text'); DOM.explanation = document.getElementById('explanation'); DOM.finalScore = document.getElementById('final-score'); DOM.finalMessage = document.getElementById('final-message'); DOM.settingsModal = document.getElementById('settings-modal'); }

function initEvents() {
    document.querySelectorAll('.topic-btn').forEach(btn => btn.addEventListener('click', () => startGame(btn.dataset.topic)));
    document.getElementById('btn-restart').addEventListener('click', restart);
    document.getElementById('btn-settings').addEventListener('click', () => { DOM.settingsModal.classList.add('show'); loadSettings(); });
    document.getElementById('btn-close-settings').addEventListener('click', () => DOM.settingsModal.classList.remove('show'));
    document.getElementById('btn-cancel-settings').addEventListener('click', () => DOM.settingsModal.classList.remove('show'));
    document.getElementById('btn-save-settings').addEventListener('click', saveSettings);
}

async function startGame(topic) {
    DOM.startScreen.classList.add('hidden');
    DOM.gameScreen.classList.remove('hidden');
    DOM.questionText.textContent = '正在生成题目...';
    DOM.optionsContainer.innerHTML = '';

    GameState.questions = [];
    GameState.currentIndex = 0;
    GameState.score = 0;
    GameState.streak = 0;
    updateScores();

    await AIService.generateQuestions(topic,
        (questions) => { GameState.questions = questions; DOM.totalQ.textContent = questions.length; showQuestion(); },
        (e) => { DOM.questionText.textContent = '生成失败: ' + e.message; }
    );
}

function showQuestion() {
    const q = GameState.questions[GameState.currentIndex];
    if (!q) return endGame();

    GameState.answered = false;
    DOM.resultFeedback.classList.add('hidden');
    DOM.currentQ.textContent = GameState.currentIndex + 1;
    DOM.progressBar.style.width = ((GameState.currentIndex / GameState.questions.length) * 100) + '%';
    DOM.questionText.textContent = q.question;

    DOM.optionsContainer.innerHTML = q.options.map((opt, i) =>
        `<button class="option-btn" data-index="${i}">${['A', 'B', 'C', 'D'][i]}. ${opt}</button>`
    ).join('');

    DOM.optionsContainer.querySelectorAll('.option-btn').forEach(btn => {
        btn.addEventListener('click', () => selectAnswer(parseInt(btn.dataset.index)));
    });
}

function selectAnswer(index) {
    if (GameState.answered) return;
    GameState.answered = true;

    const q = GameState.questions[GameState.currentIndex];
    const isCorrect = index === q.answer;
    const btns = DOM.optionsContainer.querySelectorAll('.option-btn');

    btns.forEach((btn, i) => {
        btn.classList.add('disabled');
        if (i === q.answer) btn.classList.add('correct');
        if (i === index && !isCorrect) btn.classList.add('wrong');
    });

    if (isCorrect) {
        GameState.score += 100 + (GameState.streak * 10);
        GameState.streak++;
        DOM.resultIcon.textContent = '✅';
        DOM.resultText.textContent = '正确！';
        DOM.scoreEl.classList.add('bounce');
        setTimeout(() => DOM.scoreEl.classList.remove('bounce'), 500);
    } else {
        GameState.streak = 0;
        DOM.resultIcon.textContent = '❌';
        DOM.resultText.textContent = '错误';
        DOM.gameScreen.classList.add('shake');
        setTimeout(() => DOM.gameScreen.classList.remove('shake'), 300);
    }

    DOM.explanation.textContent = q.explanation;
    DOM.resultFeedback.classList.remove('hidden');
    updateScores();

    setTimeout(() => { GameState.currentIndex++; showQuestion(); }, 2500);
}

function updateScores() { DOM.scoreEl.textContent = GameState.score; DOM.streakEl.textContent = GameState.streak; }

function endGame() {
    DOM.gameScreen.classList.add('hidden');
    DOM.endScreen.classList.remove('hidden');
    DOM.finalScore.textContent = GameState.score;

    const messages = ['继续加油！', '表现不错！', '很厉害！', '太棒了！', '完美！'];
    const idx = Math.min(Math.floor(GameState.score / 100), 4);
    DOM.finalMessage.textContent = messages[idx];
}

function restart() { DOM.endScreen.classList.add('hidden'); DOM.startScreen.classList.remove('hidden'); }

function loadSettings() { const c = AIService.getModelConfig() || {}; document.getElementById('api-url').value = c.apiUrl || ''; document.getElementById('api-key').value = c.apiKey || ''; document.getElementById('model-name').value = c.modelName || ''; }
function saveSettings() { const c = { apiUrl: document.getElementById('api-url').value.trim(), apiKey: document.getElementById('api-key').value.trim(), modelName: document.getElementById('model-name').value.trim() || 'GLM-4-Flash' }; if (!c.apiUrl || !c.apiKey) return; AIService.saveModelConfig(c); DOM.settingsModal.classList.remove('show'); }

async function init() { initDOM(); initEvents(); await AIService.initConfig(); }
document.addEventListener('DOMContentLoaded', init);
