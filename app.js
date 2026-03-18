/* app.js */
// UI Logic and Speech API Integration

// DOM Elements
const views = document.querySelectorAll('.view');
const btnBack = document.getElementById('back-to-home');
const xpDisplay = document.getElementById('xp-points');
const weekListContainer = document.getElementById('week-list');
const currentTopicElement = document.getElementById('current-topic');
const grammarBox = document.getElementById('grammar-box');
const grammarText = document.getElementById('grammar-text');

// Lesson UI Elements
const flashcardContainer = document.getElementById('current-flashcard');
const btnListen = document.getElementById('listen-btn');
const btnRecord = document.getElementById('record-btn');
const btnNext = document.getElementById('next-word-btn');
const progressBar = document.getElementById('lesson-progress');
const feedbackPanel = document.getElementById('feedback-panel');
const feedbackText = document.getElementById('feedback-text');

let currentWordIndex = 0;
let activeWeekIndex = 0;
let currentWords = [];

// Quiz Engine State
let quizQuestions = [];
let currentQuizIdx = 0;
let quizScore = 0;

// Initialize
function initApp() {
    renderDashboard();
    
    btnBack.addEventListener('click', () => {
        switchView('home-view');
        renderDashboard();
    });

    // Report listeners
    document.getElementById('open-report-btn').addEventListener('click', () => {
        openReport();
    });
    document.getElementById('back-from-report').addEventListener('click', () => {
        switchView('home-view');
    });
    document.getElementById('print-worksheet-btn').addEventListener('click', () => {
        printWorksheet();
    });

    btnListen.addEventListener('click', () => {
        if (currentWords.length > 0) {
            playTTS(currentWords[currentWordIndex].character);
        }
    });

    btnRecord.addEventListener('click', () => {
        if (currentWords.length > 0) {
            startSpeechRecognition(currentWords[currentWordIndex].character);
        }
    });

    btnNext.addEventListener('click', () => {
        currentWordIndex++;
        if(currentWordIndex >= currentWords.length) {
            // Transition to Quiz instead of finishing immediately
            startQuiz();
        } else {
            loadFlashcard(currentWordIndex);
        }
    });
    
    // Re-render dashboard if lang changes
    document.addEventListener('languageChanged', renderDashboard);
}

function renderDashboard() {
    xpDisplay.innerText = AppState.xp;
    document.getElementById('streak-points').innerText = AppState.streak + " " + (typeof t === 'function' ? t('items') : 'Days');
    
    // Circular progress update (Unlocked Week / 32)
    const progressPct = Math.min(100, Math.round((AppState.unlockedWeek / 32) * 100));
    const circle = document.querySelector('.circular-chart .circle');
    if (circle) {
        circle.setAttribute('stroke-dasharray', `${progressPct}, 100`);
    }
    const pctText = document.querySelector('.percentage');
    if (pctText) {
        pctText.textContent = `${progressPct}%`;
    }

    // Render Week List
    weekListContainer.innerHTML = '';
    CurriculumData.forEach((weekData, index) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'node-wrapper';
        
        const btn = document.createElement('button');
        
        let statusClass = '';
        let iconHtml = '';
        
        if (weekData.week < AppState.unlockedWeek) {
            statusClass = 'completed';
            iconHtml = `<div style="font-size:1.8rem;">⭐</div>`;
        } else if (weekData.week === AppState.unlockedWeek) {
            statusClass = '';
            iconHtml = `<div style="font-size:1.8rem;">📍</div>`;
        } else {
            statusClass = 'locked';
            iconHtml = `<div style="font-size:1.8rem;">🔒</div>`;
        }
        
        btn.className = `week-btn ${statusClass}`;
        
        // Tooltip for detailed info
        let itemsLabel = typeof t === 'function' ? t('items') : 'Items';
        let tooltipText = `${weekData.title}\n${weekData.words.length} ${itemsLabel}\nGrammar: ${weekData.grammar && String(weekData.grammar).toLowerCase()!=='nan' ? weekData.grammar : 'None'}`;
        btn.title = tooltipText;
        
        // Button Inner HTML (Clean Number or Icon)
        btn.innerHTML = `${iconHtml}<div style="font-size:0.9rem; margin-top:-5px;">W${weekData.week}</div>`;
        
        if (statusClass !== 'locked') {
            btn.onclick = () => {
                startLesson(index);
            };
        }
        
        // Description below button
        const label = document.createElement('div');
        label.className = 'node-label';
        // Extract just the English/Pinyin part of the title if it's too long, or slice it
        let shortTitle = weekData.title.split(' ')[0] + ' ' + (weekData.title.split(' ')[1] || '');
        if (shortTitle.length > 15) shortTitle = shortTitle.substring(0, 15) + '...';
        label.innerText = shortTitle;
        
        wrapper.appendChild(btn);
        wrapper.appendChild(label);
        weekListContainer.appendChild(wrapper);
    });
}

function switchView(viewId) {
    views.forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
}

function startLesson(weekIndex) {
    activeWeekIndex = weekIndex;
    currentWordIndex = 0;
    
    const weekData = CurriculumData[weekIndex];
    currentWords = weekData.words;
    
    // Gamification Dynamic Background Based on EDA Topic
    const tLower = weekData.title.toLowerCase();
    if (tLower.includes('color')) document.body.style.background = '#FFF59D'; // Soft Yellow
    else if (tLower.includes('food') || tLower.includes('fruit')) document.body.style.background = '#C8E6C9'; // Soft Green
    else if (tLower.includes('shopping')) document.body.style.background = '#F8BBD0'; // Soft Pink
    else if (tLower.includes('transportation')) document.body.style.background = '#B3E5FC'; // Soft Blue 
    else document.body.style.background = '#f4f4f9';
    
    if (weekData.grammar && weekData.grammar.trim() !== '' && weekData.grammar.toLowerCase() !== 'nan') {
        grammarBox.style.display = 'block';
        grammarText.innerText = weekData.grammar;
    } else {
        grammarBox.style.display = 'none';
    }
    
    // Some weeks are review weeks and might lack words. Handle edge case.
    if (currentWords.length === 0) {
        alert("This week is a review week with no new flashcards yet!");
        if (weekData.week === AppState.unlockedWeek) {
            AppState.unlockedWeek++;
            AppState.xp += 100; // Bonus for review
            saveState();
        }
        renderDashboard();
        return;
    }
    
    currentTopicElement.innerText = `${typeof t === 'function'?t('week'):'Week'} ${weekData.week}: ${weekData.title}`;
    switchView('lesson-view');
    loadFlashcard(currentWordIndex);
}

function loadFlashcard(index) {
    const word = currentWords[index];
    flashcardContainer.innerHTML = `
        <div class="fc-pinyin">${word.pinyin || ''}</div>
        <div class="fc-character">${word.character}</div>
        <div class="fc-meaning">${word.english || 'Review'}</div>
        <div class="fc-thai">${word.thai || 'ทบทวน'}</div>
    `;
    progressBar.style.width = `${((index) / currentWords.length) * 100}%`;
    
    // Reset feedback
    feedbackPanel.className = 'feedback-panel hidden';
    
    // Auto-play TTS for the new word
    setTimeout(() => playTTS(word.character), 500);
}

// === QUIZ ENGINE ===
function startQuiz() {
    quizQuestions = [];
    currentQuizIdx = 0;
    quizScore = 0;
    
    let sourceWords = currentWords.filter(w => w.english && w.english !== 'Review/Concept');
    
    // If not enough words to quiz, just skip quiz
    if (sourceWords.length < 1) {
        finishLesson(100);
        return;
    }
    
    // Generate up to 3 questions
    let maxQ = Math.min(3, sourceWords.length);
    for(let i=0; i<maxQ; i++) {
        let qWord = sourceWords[i];
        let options = [qWord];
        
        // Grab random words for distractors
        let attempts = 0;
        while(options.length < 4 && attempts < 50) {
             attempts++;
             let randWeek = CurriculumData[Math.floor(Math.random() * 32)];
             if(randWeek.words && randWeek.words.length > 0) {
                 let randWord = randWeek.words[Math.floor(Math.random() * randWeek.words.length)];
                 if(randWord.english && randWord.english !== 'Review/Concept' && !options.includes(randWord)) {
                     options.push(randWord);
                 }
             }
        }
        
        // Shuffle options
        options.sort(() => Math.random() - 0.5);
        quizQuestions.push({ target: qWord, options: options });
    }
    
    switchView('quiz-view');
    loadQuizQuestion();
}

function loadQuizQuestion() {
    if (currentQuizIdx >= quizQuestions.length) {
        finishLesson(Math.round((quizScore / quizQuestions.length) * 100));
        return;
    }
    
    const qData = quizQuestions[currentQuizIdx];
    document.getElementById('quiz-target-word').innerText = qData.target.character;
    
    const optionsContainer = document.getElementById('quiz-options');
    optionsContainer.innerHTML = '';
    
    const qFeedback = document.getElementById('quiz-feedback');
    qFeedback.className = 'feedback-panel hidden';
    
    qData.options.forEach(opt => {
        let btn = document.createElement('button');
        btn.className = 'week-btn'; // steal week-btn styling for quiz options
        btn.style.width = '100%';
        btn.style.textAlign = 'center';
        btn.innerText = (currentLang === 'th') ? opt.thai : opt.english;
        
        btn.onclick = () => {
            // Disable buttons after click
            Array.from(optionsContainer.children).forEach(b => b.disabled = true);
            
            if(opt.character === qData.target.character) {
                btn.style.backgroundColor = '#E8F5E9';
                btn.style.borderColor = '#4CAF50';
                quizScore++;
                qFeedback.className = 'feedback-panel feedback-success';
                qFeedback.innerText = typeof t === 'function' ? t('msg_correct') : 'Correct! +5 XP';
                AppState.xp += 5;
            } else {
                btn.style.backgroundColor = '#FFEBEE';
                btn.style.borderColor = '#F44336';
                qFeedback.className = 'feedback-panel feedback-try-again';
                qFeedback.innerText = (typeof t === 'function' ? t('msg_incorrect') : 'Wrong! Correct was: ') + ((currentLang === 'th') ? qData.target.thai : qData.target.english);
            }
            
            setTimeout(() => {
                currentQuizIdx++;
                loadQuizQuestion();
            }, 2000);
        };
        optionsContainer.appendChild(btn);
    });
    
    playTTS(qData.target.character);
}

function finishLesson(score) {
    const weekNum = CurriculumData[activeWeekIndex].week;
    const isNewCompletion = (weekNum === AppState.unlockedWeek);
    const xpEarned = currentWords.length * 10;
    
    AppState.xp += xpEarned;
    if(!AppState.quizScores) AppState.quizScores = {};
    AppState.quizScores[weekNum] = score;
    
    if (isNewCompletion) {
        AppState.unlockedWeek = Math.min(32, AppState.unlockedWeek + 1);
    }
    
    saveState();
    
    // GAMIFICATION: Confetti!
    if (score >= 80 && typeof confetti === 'function') {
        confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 }
        });
        
        let yayAudio = new Audio('https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3');
        yayAudio.play().catch(e => console.log('Audio restricted'));
    }
    
    alert(`🎉 Excellent! You completed Week ${weekNum}! (+${xpEarned} XP) Score: ${score}%`);
    document.body.style.background = '#f4f4f9'; // reset bg
    switchView('home-view');
    renderDashboard();
}

// === REPORT & WORKSHEET VIEW ===
function openReport() {
    switchView('report-view');
    document.getElementById('report-unlocked').innerText = (AppState.unlockedWeek - 1);
    
    const scoresContainer = document.getElementById('report-scores');
    scoresContainer.innerHTML = '';
    
    if(!AppState.quizScores) AppState.quizScores = {};
    
    for(let i=1; i<AppState.unlockedWeek; i++) {
        let score = AppState.quizScores[i] || 0;
        let color = score >= 80 ? '#4CAF50' : (score >= 50 ? '#FF9800' : '#F44336');
        
        scoresContainer.innerHTML += `
            <div style="display:flex; justify-content:space-between; margin-bottom:10px; padding:10px; background:#f9f9f9; border-radius:5px;">
                <span>${typeof t ==='function'?t('week'):'Week'} ${i}</span>
                <span style="color:${color}; font-weight:bold;">${score}%</span>
            </div>
        `;
    }
}

function printWorksheet() {
    let weekData = CurriculumData[activeWeekIndex];
    if (AppState.unlockedWeek > 1) {
        // give them the worksheet for the last fully unlocked week
        weekData = CurriculumData[AppState.unlockedWeek - 2]; 
    }
    
    let html = `<html><head><title>Worksheet Week ${weekData.week}</title>
    <style>
        body { font-family: 'Times New Roman', serif; padding: 40px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .cell { border: 1px solid #000; padding: 20px; text-align: center; }
        .char { font-size: 3rem; margin-bottom: 20px; }
        .trace { border-bottom: 2px dashed #ccc; width: 100%; height: 50px; }
    </style></head><body>
    <h1>${weekData.title} - Handwriting Worksheet</h1>
    <div class="grid">`;
    
    weekData.words.forEach(w => {
        if(w.character) {
            html += `<div class="cell">
                        <div class="char">${w.character}</div>
                        <div>${w.pinyin} | ${w.english}</div>
                        <div class="trace"></div><div class="trace"></div>
                     </div>`;
        }
    });
    
    html += `</div></body></html>`;
    
    let printWin = window.open('', '', 'width=800,height=600');
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    printWin.print();
}

// === Speech Synthesis (TTS) ===
function playTTS(text) {
    if ('speechSynthesis' in window) {
        const msg = new SpeechSynthesisUtterance(text);
        msg.lang = 'zh-CN'; // Mandarin Chinese
        msg.rate = 0.8; // Slightly slower for beginners
        window.speechSynthesis.speak(msg);
    } else {
        alert("Sorry, your browser doesn't support Text-to-Speech.");
    }
}

window.playTTS = playTTS; // Expose to HTML inline onclick attributes

// === Speech Recognition (STT) ===
function startSpeechRecognition(targetWord) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        alert("Sorry, your browser doesn't support Speech Recognition. Try using Chrome.");
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    btnRecord.textContent = "🎙️ Listening... / กำลังฟัง...";
    btnRecord.style.background = "#FFCDD2";

    recognition.start();

    recognition.onresult = function(event) {
        const spokenWord = event.results[0][0].transcript;
        const confidence = event.results[0][0].confidence;
        
        console.log("Heard:", spokenWord, "Target:", targetWord, "Conf:", confidence);
        
        btnRecord.textContent = typeof t==='function'?t('btn_speak'):"🎤 Speak";
        btnRecord.style.background = "#FFEBEE";

        if (spokenWord.includes(targetWord) || targetWord.includes(spokenWord)) {
            showFeedback(true, (typeof t==='function'?t('msg_correct'):"Great pronunciation! 🌟 +5 XP"));
            AppState.xp += 5;
            saveState();
            
            // Confetti burst for getting it right
            if (typeof confetti === 'function') confetti({ particleCount: 30, spread: 40 });
        } else {
            showFeedback(false, `You said "${spokenWord}". Try again!`);
        }
    };

    recognition.onerror = function(event) {
        console.error("Speech reco error", event.error);
        btnRecord.textContent = typeof t==='function'?t('btn_speak'):"🎤 Speak";
        btnRecord.style.background = "#FFEBEE";
        showFeedback(false, "Couldn't hear clearly. Try again!");
    };
    
    recognition.onend = function() {
        btnRecord.textContent = typeof t==='function'?t('btn_speak'):"🎤 Speak";
        btnRecord.style.background = "#FFEBEE";
    };
}

function showFeedback(isSuccess, message) {
    feedbackPanel.className = `feedback-panel ${isSuccess ? 'feedback-success' : 'feedback-try-again'}`;
    feedbackText.innerText = message;
    
    if(isSuccess) {
        setTimeout(() => feedbackPanel.classList.add('hidden'), 3000);
    }
}

// === CHATBOT UI LOGIC ===
const chatContainer = document.getElementById('chatbot-window');
const chatToggleBtn = document.getElementById('chatbot-toggle-btn');
const chatCloseBtn = document.getElementById('chatbot-close-btn');
const chatSendBtn = document.getElementById('chatbot-send-btn');
const chatInput = document.getElementById('chatbot-input');
const chatMsgs = document.getElementById('chatbot-messages');

chatToggleBtn.addEventListener('click', () => {
    chatContainer.classList.remove('hidden');
    chatToggleBtn.style.display = 'none';
});

chatCloseBtn.addEventListener('click', () => {
    chatContainer.classList.add('hidden');
    chatToggleBtn.style.display = 'block';
});

chatSendBtn.addEventListener('click', sendChatMsg);
chatInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') sendChatMsg(); });

function sendChatMsg() {
    const text = chatInput.value.trim();
    if (!text) return;
    
    // Add user msg
    addChatMsg(text, 'user-msg');
    chatInput.value = '';
    
    // Simulate thinking
    setTimeout(() => {
        const response = generateAIResponse(text.toLowerCase());
        addChatMsg(response, 'ai-msg');
    }, 600);
}

function addChatMsg(text, className) {
    const div = document.createElement('div');
    div.className = `chat-msg ${className}`;
    div.innerText = text;
    chatMsgs.appendChild(div);
    chatMsgs.scrollTop = chatMsgs.scrollHeight;
}

function generateAIResponse(q) {
    q = q.toLowerCase().trim();
    
    // Optional: map arabic numerals to english strings to cover edge cases like "Number 1"
    const numMap = {'0':'zero', '1':'one', '2':'two', '3':'three', '4':'four', '5':'five', '6':'six', '7':'seven', '8':'eight', '9':'nine', '10':'ten'};
    let queryWords = q.replace(/[^a-z0-9\s]/g, '').split(/\s+/);
    let mappedQueryWords = queryWords.map(w => numMap[w] || w);
    let mappedQ = mappedQueryWords.join(' ');
    
    // 1. Search Knowledge Base (All 32 Weeks)
    let allWords = [];
    CurriculumData.forEach(week => {
        if (week.words) {
            week.words.forEach(w => allWords.push({ ...w, week: week.week }));
        }
    });

    // Check if asking about specific English literal
    for (let word of allWords) {
        if (!word.english || word.english === 'Review/Concept') continue;
        const enMatch = word.english.toLowerCase();
        
        // Match exact words in the query array
        if (mappedQueryWords.includes(enMatch) || mappedQ.includes(` ${enMatch} `) || mappedQ.endsWith(` ${enMatch}`) || mappedQ.startsWith(`${enMatch} `) || mappedQ === enMatch) {
            return `"${word.english}" in Chinese is ${word.character} (${word.pinyin}). You will learn this in Week ${word.week}!`;
        }
        
        // Thai Check
        if (word.thai && q.includes(word.thai)) {
            return `"${word.thai}" in Chinese is ${word.character} (${word.pinyin}). You learn this in Week ${word.week}.`;
        }
    }
    
    // 2. Grammar Requests
    if (q.includes('grammar') || q.includes('rule')) {
       // Support queries like "grammar for week 7"
       const weekMatch = q.match(/week (\d+)/i);
       if (weekMatch) {
           let wNum = parseInt(weekMatch[1]);
           let wData = CurriculumData.find(w => w.week === wNum);
           if (wData && wData.grammar && wData.grammar.trim() !== '' && wData.grammar.toLowerCase() !== 'nan') {
               return `The grammar for Week ${wNum} is: ${wData.grammar}.`;
           }
           if (wData) return `Week ${wNum} doesn't have a specific grammar rule, it focuses heavily on vocabulary practice.`;
           return `I couldn't find Week ${wNum} in the curriculum!`;
       }
       
       // Default to current week grammar
       let wData = CurriculumData[activeWeekIndex];
       if(wData && wData.grammar && wData.grammar.trim() !== '' && wData.grammar.toLowerCase() !== 'nan') {
           return `For our current week (Week ${wData.week}), the grammar rule is: ${wData.grammar}.`;
       }
       return "I know all the grammar rules! Try asking me: 'What is the grammar for Week 13?'";
    }
    
    // 3. General queries & Pronunciation
    if (q.includes('pronounce') || q.includes('say') || q.includes('sound')) {
        let sourceWords = currentWords.filter(w => w.english && w.english !== 'Review/Concept');
        if(sourceWords.length > 0) {
            let example = sourceWords[0];
            return `Try saying ${example.character} (${example.pinyin}). It means '${example.english}'. Ensure you follow the tone marks!`;
        }
    }
    
    // 4. Progress queries
    if (q.includes('xp') || q.includes('score')) {
        return `You currently have ${AppState.xp} XP! Keep doing Quizzes and passing Voice tests to get more!`;
    }
    if (q.includes('hello') || q.includes('hi')) {
        return "你好! (Nǐ hǎo) I am your AI Tutor. I know all 150 words from the 32-week curriculum! Ask me how to say any word, or ask about grammar!";
    }

    return "Hmm, I didn't find that exact word in our 32-Week Curriculum blueprint. Try asking something like 'How to say mother', 'What is the grammar for Week 13?', or 'How to say Number 1'.";
}

// Boot up
document.addEventListener('DOMContentLoaded', initApp);
