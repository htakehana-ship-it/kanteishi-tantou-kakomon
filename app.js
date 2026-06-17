const questionBank = window.KANTEISHI_QUESTION_BANK || [];
const quizMeta = window.KANTEISHI_QUIZ_META || {};

const PROGRESS_KEY = "kanteishiShortAnswerProgress:v3";
const UI_KEY = "kanteishiShortAnswerUi:v3";

const subjectLabels = {
  law: "行政法規",
  theory: "鑑定評価理論",
};

const elements = {
  yearControls: document.getElementById("yearControls"),
  subjectControls: document.getElementById("subjectControls"),
  modeControls: document.getElementById("modeControls"),
  searchInput: document.getElementById("searchInput"),
  setTitle: document.getElementById("setTitle"),
  filteredCount: document.getElementById("filteredCount"),
  questionIndex: document.getElementById("questionIndex"),
  questionMeta: document.getElementById("questionMeta"),
  questionTitle: document.getElementById("questionTitle"),
  questionText: document.getElementById("questionText"),
  choiceList: document.getElementById("choiceList"),
  answerPanel: document.getElementById("answerPanel"),
  answerText: document.getElementById("answerText"),
  resultText: document.getElementById("resultText"),
  flagButton: document.getElementById("flagButton"),
  revealButton: document.getElementById("revealButton"),
  prevButton: document.getElementById("prevButton"),
  nextButton: document.getElementById("nextButton"),
  randomButton: document.getElementById("randomButton"),
  resetProgressButton: document.getElementById("resetProgressButton"),
  answeredStat: document.getElementById("answeredStat"),
  accuracyStat: document.getElementById("accuracyStat"),
  flaggedStat: document.getElementById("flaggedStat"),
  visibleStat: document.getElementById("visibleStat"),
  pdfLinks: document.getElementById("pdfLinks"),
  historyList: document.getElementById("historyList"),
};

let progress = loadJson(PROGRESS_KEY, {});
let ui = {
  year: getYears()[0]?.era || "R08",
  subject: "law",
  mode: "all",
  search: "",
  currentId: null,
  history: [],
  ...loadJson(UI_KEY, {}),
};

function loadJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function saveProgress() {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function saveUi() {
  localStorage.setItem(UI_KEY, JSON.stringify(ui));
}

function getYears() {
  const map = new Map();
  questionBank.forEach((item) => {
    map.set(item.era, {
      era: item.era,
      label: item.year,
      westernYear: item.westernYear,
    });
  });
  return [...map.values()].sort((a, b) => b.westernYear - a.westernYear);
}

function getSubjects() {
  return Object.entries(quizMeta.subjects || {
    law: "不動産に関する行政法規",
    theory: "不動産の鑑定評価に関する理論",
  });
}

function normalizeQuery(value) {
  return value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, "");
}

function baseQuestions() {
  return questionBank
    .filter((item) => item.era === ui.year && item.subject === ui.subject)
    .sort((a, b) => a.number - b.number);
}

function filteredQuestions() {
  const query = normalizeQuery(ui.search);
  return baseQuestions().filter((item) => {
    const saved = progress[item.id] || {};
    if (ui.mode === "unanswered" && saved.selected) return false;
    if (ui.mode === "missed" && saved.correct !== false) return false;
    if (ui.mode === "flagged" && !saved.flagged) return false;

    if (!query) return true;
    const haystack = normalizeQuery([
      item.year,
      item.subjectName,
      item.number,
      item.question,
      ...item.choices,
    ].join(" "));
    return haystack.includes(query);
  });
}

function currentQuestion() {
  return questionBank.find((item) => item.id === ui.currentId) || filteredQuestions()[0] || null;
}

function ensureCurrentQuestion() {
  const filtered = filteredQuestions();
  if (!filtered.length) {
    ui.currentId = null;
    saveUi();
    return;
  }
  if (!filtered.some((item) => item.id === ui.currentId)) {
    ui.currentId = filtered[0].id;
    saveUi();
  }
}

function ensureProgress(id) {
  progress[id] ||= {
    selected: null,
    revealed: false,
    correct: null,
    flagged: false,
    attempts: 0,
    updatedAt: null,
  };
  return progress[id];
}

function renderControls() {
  elements.yearControls.innerHTML = "";
  getYears().forEach((year) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = year.label.replace("令和", "R");
    button.className = year.era === ui.year ? "active" : "";
    button.addEventListener("click", () => {
      ui.year = year.era;
      ui.currentId = null;
      saveUi();
      render();
    });
    elements.yearControls.append(button);
  });

  elements.subjectControls.innerHTML = "";
  getSubjects().forEach(([key]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = subjectLabels[key] || key;
    button.className = key === ui.subject ? "active" : "";
    button.addEventListener("click", () => {
      ui.subject = key;
      ui.currentId = null;
      saveUi();
      render();
    });
    elements.subjectControls.append(button);
  });

  [...elements.modeControls.querySelectorAll("button")].forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === ui.mode);
  });
  elements.searchInput.value = ui.search;
}

function renderIndex(filtered, current) {
  elements.questionIndex.innerHTML = "";
  elements.filteredCount.textContent = `${filtered.length}問`;
  elements.visibleStat.textContent = String(filtered.length);

  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "該当なし";
    elements.questionIndex.append(empty);
    return;
  }

  filtered.forEach((item) => {
    const saved = progress[item.id] || {};
    const button = document.createElement("button");
    button.type = "button";
    button.className = "index-button";
    button.textContent = item.number;
    button.title = `${item.year} ${subjectLabels[item.subject]} 問題${item.number}`;
    button.classList.toggle("current", current?.id === item.id);
    button.classList.toggle("correct", saved.correct === true);
    button.classList.toggle("incorrect", saved.correct === false);
    button.classList.toggle("flagged", !!saved.flagged);
    button.addEventListener("click", () => {
      ui.currentId = item.id;
      saveUi();
      render();
    });
    elements.questionIndex.append(button);
  });
}

function renderQuestion(question) {
  if (!question) {
    elements.questionMeta.textContent = "-";
    elements.questionTitle.textContent = "問題がありません";
    elements.questionText.textContent = "";
    elements.choiceList.innerHTML = "";
    elements.answerPanel.hidden = true;
    elements.pdfLinks.innerHTML = "";
    elements.flagButton.disabled = true;
    elements.revealButton.disabled = true;
    elements.revealButton.textContent = "選択してください";
    return;
  }

  const saved = ensureProgress(question.id);
  elements.flagButton.disabled = false;
  elements.revealButton.disabled = saved.selected === null || saved.revealed;
  elements.revealButton.textContent = saved.selected === null ? "回答を選択" : (saved.revealed ? "表示済み" : "正解を表示");
  elements.flagButton.setAttribute("aria-pressed", String(!!saved.flagged));
  elements.questionMeta.textContent = `${question.year} / ${question.subjectName}`;
  elements.questionTitle.textContent = `問題 ${question.number}`;
  elements.questionText.textContent = question.question;
  elements.choiceList.innerHTML = "";

  question.choices.forEach((choice, index) => {
    const number = index + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-button";
    button.classList.toggle("selected", saved.selected === number);
    if (saved.revealed && question.answer === number) button.classList.add("correct");
    if (saved.revealed && saved.selected === number && question.answer !== number) button.classList.add("incorrect");
    button.setAttribute("aria-pressed", String(saved.selected === number));
    button.innerHTML = `<span class="choice-number">${number}</span><span class="choice-text"></span>`;
    button.querySelector(".choice-text").textContent = choice;
    button.addEventListener("click", () => selectChoice(question, number));
    elements.choiceList.append(button);
  });

  elements.answerPanel.hidden = !saved.revealed;
  elements.answerText.textContent = saved.revealed ? `${question.answer}` : "";
  elements.resultText.textContent = "";
  elements.resultText.className = "result-text";
  if (saved.revealed) {
    if (saved.selected === null) {
      elements.resultText.textContent = "未選択";
    } else if (saved.correct) {
      elements.resultText.textContent = "正解";
      elements.resultText.classList.add("correct");
    } else {
      elements.resultText.textContent = `選択 ${saved.selected}`;
      elements.resultText.classList.add("incorrect");
    }
  }

  renderPdfLinks(question, saved.revealed);
}

function renderPdfLinks(question, showAnswers) {
  const links = [
    ["問題PDF", question.questionPdf, "local"],
    ["公式 問題", question.sourceQuestionUrl, "MLIT"],
  ];
  if (showAnswers) {
    links.splice(1, 0, ["正解PDF", question.answerPdf, "local"]);
    links.push(["公式 正解", question.sourceAnswerUrl, "MLIT"]);
  }
  elements.pdfLinks.innerHTML = "";
  links.forEach(([label, href, badge]) => {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.target = "_blank";
    anchor.rel = "noreferrer";
    anchor.textContent = label;
    const span = document.createElement("span");
    span.textContent = badge;
    anchor.append(span);
    elements.pdfLinks.append(anchor);
  });
  if (!showAnswers) {
    const hint = document.createElement("p");
    hint.className = "link-hint";
    hint.textContent = "正解PDFは回答選択後に表示されます。";
    elements.pdfLinks.append(hint);
  }
}

function renderStats() {
  const questions = baseQuestions();
  const answered = questions.filter((item) => progress[item.id]?.selected).length;
  const correct = questions.filter((item) => progress[item.id]?.correct === true).length;
  const flagged = questionBank.filter((item) => progress[item.id]?.flagged).length;
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0;

  elements.answeredStat.textContent = `${answered}/${questions.length}`;
  elements.accuracyStat.textContent = `${accuracy}%`;
  elements.flaggedStat.textContent = String(flagged);
}

function renderHistory() {
  elements.historyList.innerHTML = "";
  const history = ui.history || [];
  if (!history.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "記録なし";
    elements.historyList.append(empty);
    return;
  }

  history.slice(0, 8).forEach((item) => {
    const row = document.createElement("div");
    row.className = `history-item ${item.correct ? "correct" : "incorrect"}`;
    row.innerHTML = `<strong></strong><span></span>`;
    row.querySelector("strong").textContent = item.correct ? "正解" : "誤答";
    row.querySelector("span").textContent = `${item.year} ${subjectLabels[item.subject]} 問題${item.number} / 選択${item.selected} / 正解${item.answer}`;
    elements.historyList.append(row);
  });
}

function selectChoice(question, number) {
  const saved = ensureProgress(question.id);
  if (saved.revealed) return;
  saved.selected = number;
  saved.revealed = true;
  saved.correct = saved.selected === question.answer;
  saved.attempts += 1;
  saved.updatedAt = new Date().toISOString();

  ui.history = [
    {
      id: question.id,
      year: question.year,
      subject: question.subject,
      number: question.number,
      selected: saved.selected,
      answer: question.answer,
      correct: saved.correct,
    },
    ...(ui.history || []).filter((item) => item.id !== question.id),
  ].slice(0, 12);

  saveProgress();
  saveUi();
  render();
}

function revealAnswer() {
  const question = currentQuestion();
  if (!question) return;

  const saved = ensureProgress(question.id);
  if (saved.selected === null || saved.revealed) return;
  const wasRevealed = saved.revealed;
  saved.revealed = true;
  saved.updatedAt = new Date().toISOString();

  if (saved.selected !== null) {
    saved.correct = saved.selected === question.answer;
    if (!wasRevealed) {
      saved.attempts += 1;
      ui.history = [
        {
          id: question.id,
          year: question.year,
          subject: question.subject,
          number: question.number,
          selected: saved.selected,
          answer: question.answer,
          correct: saved.correct,
        },
        ...(ui.history || []).filter((item) => item.id !== question.id),
      ].slice(0, 12);
    }
  }

  saveProgress();
  saveUi();
  render();
}

function toggleFlag() {
  const question = currentQuestion();
  if (!question) return;
  const saved = ensureProgress(question.id);
  saved.flagged = !saved.flagged;
  saved.updatedAt = new Date().toISOString();
  saveProgress();
  render();
}

function move(delta) {
  const filtered = filteredQuestions();
  if (!filtered.length) return;
  const index = Math.max(0, filtered.findIndex((item) => item.id === ui.currentId));
  const nextIndex = (index + delta + filtered.length) % filtered.length;
  ui.currentId = filtered[nextIndex].id;
  saveUi();
  render();
}

function moveRandom() {
  const filtered = filteredQuestions();
  if (!filtered.length) return;
  const pool = filtered.filter((item) => item.id !== ui.currentId);
  const target = pool.length ? pool[Math.floor(Math.random() * pool.length)] : filtered[0];
  ui.currentId = target.id;
  saveUi();
  render();
}

function resetProgress() {
  const ok = window.confirm("保存済みの解答履歴と復習フラグを削除します。");
  if (!ok) return;
  progress = {};
  ui.history = [];
  saveProgress();
  saveUi();
  render();
}

function render() {
  ensureCurrentQuestion();
  renderControls();
  const filtered = filteredQuestions();
  const question = currentQuestion();
  const currentYear = getYears().find((year) => year.era === ui.year);
  elements.setTitle.textContent = `${currentYear?.label || ui.year} ${subjectLabels[ui.subject] || ui.subject}`;
  renderIndex(filtered, question);
  renderQuestion(question);
  renderStats();
  renderHistory();
}

elements.modeControls.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-mode]");
  if (!button) return;
  ui.mode = button.dataset.mode;
  ui.currentId = null;
  saveUi();
  render();
});

elements.searchInput.addEventListener("input", (event) => {
  ui.search = event.target.value;
  ui.currentId = null;
  saveUi();
  render();
});

elements.flagButton.addEventListener("click", toggleFlag);
elements.revealButton.addEventListener("click", revealAnswer);
elements.prevButton.addEventListener("click", () => move(-1));
elements.nextButton.addEventListener("click", () => move(1));
elements.randomButton.addEventListener("click", moveRandom);
elements.resetProgressButton.addEventListener("click", resetProgress);

document.addEventListener("keydown", (event) => {
  const activeTag = document.activeElement?.tagName;
  if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
  if (/^[1-5]$/.test(event.key)) {
    const question = currentQuestion();
    if (question) selectChoice(question, Number(event.key));
  }
  if (event.key === "Enter") revealAnswer();
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === "ArrowRight") move(1);
  if (event.key.toLowerCase() === "f") toggleFlag();
});

render();
