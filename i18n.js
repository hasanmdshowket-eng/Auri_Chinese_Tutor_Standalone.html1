/* i18n.js - Trilingual Support for AI Tutor */

const translations = {
    en: {
        "app_title": "AI Tutor",
        "xp_label": "XP",
        "welcome": "Welcome to AI Tutor!",
        "select_week": "Select a Week to begin",
        "course_progress": "Course Progress",
        "streak_title": "Learning Streak",
        "streak_keep_it_up": "Keep it up to earn the Pinyin Master badge!",
        "curriculum_title": "Curriculum (32 Weeks)",
        "week": "Week",
        "words": "Words",
        "items": "Items",
        "btn_back": "← Back",
        "btn_listen": "🔊 Listen",
        "btn_speak": "🎤 Speak",
        "btn_next": "Next ➔",
        "grammar_focus": "📖 Grammar Focus:",
        "quiz_title": "Week Quiz",
        "quiz_question": "Select the correct meaning for:",
        "quiz_submit": "Submit Answer",
        "quiz_finish": "Finish Lesson",
        "report_btn": "📊 Progress Report",
        "worksheet_btn": "🖨️ Print Worksheet",
        "report_title": "Student Progress Report",
        "score_label": "Quiz Score",
        "overall_progress": "Overall Progress",
        "btn_close": "Close",
        "msg_correct": "Correct! +5 XP",
        "msg_incorrect": "Wrong! The correct answer was: "
    },
    th: {
        "app_title": "ครูสอน AI",
        "xp_label": "แต้ม (XP)",
        "welcome": "ยินดีต้อนรับสู่ครูสอน AI!",
        "select_week": "เลือกสัปดาห์เพื่อเริ่มต้น",
        "course_progress": "ความคืบหน้าของหลักสูตร",
        "streak_title": "สถิติการเรียนรู้ต่อเนื่อง",
        "streak_keep_it_up": "สู้ต่อไปเพื่อรับป้าย Pinyin Master!",
        "curriculum_title": "หลักสูตร (32 สัปดาห์)",
        "week": "สัปดาห์",
        "words": "คำ",
        "items": "รายการ",
        "btn_back": "← กลับ",
        "btn_listen": "🔊 ฟัง",
        "btn_speak": "🎤 พูด",
        "btn_next": "ถัดไป ➔",
        "grammar_focus": "📖 ไวยากรณ์:",
        "quiz_title": "แบบทดสอบประจำสัปดาห์",
        "quiz_question": "เลือกความหมายที่ถูกต้องสำหรับ:",
        "quiz_submit": "ส่งคำตอบ",
        "quiz_finish": "เรียนจบ",
        "report_btn": "📊 รายงานความคืบหน้า",
        "worksheet_btn": "🖨️ พิมพ์ใบงาน",
        "report_title": "รายงานความคืบหน้าของนักเรียน",
        "score_label": "คะแนนแบบทดสอบ",
        "overall_progress": "ความคืบหน้าโดยรวม",
        "btn_close": "ปิด",
        "msg_correct": "ถูกต้อง! +5 XP",
        "msg_incorrect": "ผิด! คำตอบที่ถูกต้องคือ: "
    },
    zh: {
        "app_title": "AI 辅导",
        "xp_label": "经验值 (XP)",
        "welcome": "欢迎来到AI辅导！",
        "select_week": "请选择要开始的周",
        "course_progress": "课程进度",
        "streak_title": "连续学习",
        "streak_keep_it_up": "坚持下去，赢取拼音大师徽章！",
        "curriculum_title": "课程表 (32周)",
        "week": "第",
        "words": "个词",
        "items": "项",
        "btn_back": "← 返回",
        "btn_listen": "🔊 听",
        "btn_speak": "🎤 说",
        "btn_next": "下一个 ➔",
        "grammar_focus": "📖 语法重点：",
        "quiz_title": "每周测试",
        "quiz_question": "请选出正确的意思：",
        "quiz_submit": "提交答案",
        "quiz_finish": "完成课程",
        "report_btn": "📊 进度报告",
        "worksheet_btn": "🖨️ 打印练习册",
        "report_title": "学生进度报告",
        "score_label": "测试成绩",
        "overall_progress": "总体进度",
        "btn_close": "关闭",
        "msg_correct": "回答正确！+5 XP",
        "msg_incorrect": "错误！正确答案是："
    }
};

let currentLang = localStorage.getItem('auri_lang') || 'en';

function setLang(lang) {
    if (translations[lang]) {
        currentLang = lang;
        localStorage.setItem('auri_lang', lang);
        applyTranslations();
    }
}

function t(key) {
    return translations[currentLang][key] || key;
}

function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[currentLang][key]) {
            if (el.tagName === 'INPUT' && el.type === 'button') {
                el.value = translations[currentLang][key];
            } else {
                el.innerHTML = translations[currentLang][key];
            }
        }
    });

    // Update dynamic language toggle selected
    const langSelect = document.getElementById('lang-select');
    if (langSelect) langSelect.value = currentLang;
    
    // Broadcast event for dynamic JS elements (like the week buttons) to re-render
    document.dispatchEvent(new Event('languageChanged'));
}

document.addEventListener('DOMContentLoaded', () => {
    applyTranslations();
});
