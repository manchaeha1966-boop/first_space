// 문제는 questions.csv 에서 관리합니다. (문제반영.bat 이 questions.js 로 바꿔 줍니다)
const data = window.QUIZ_DATA || [];
// 메인 사이드바에는 태양계·일반 묶음만 나옵니다.
const allQuestions = data.filter(item => item.topic === "solar" || item.topic === "");

// 페이지에 data-topic이 있으면 그 주제의 문제만, 없으면 전체를 보여 줍니다.
const topic = document.body.dataset.topic;
let questions = topic ? allQuestions.filter(item => item.topic === topic) : allQuestions;


const cards = document.getElementById("cards");
const scoreText = document.getElementById("score");
let solved = 0;
let correct = 0;

function showScore() {
  scoreText.textContent = `정답 ${correct}개 · 푼 문제 ${solved}/${questions.length}`;
}

// 다 풀면 틀린 문제의 풀이 카드를 붙입니다.
function showReview(wrongList) {
  const inPopup = Boolean(cards.closest("dialog"));
  const list = wrongList.slice().sort((a, b) => a.number - b.number);

  function addCard(label, title, lines) {
    const card = document.createElement("div");
    card.className = "quiz-card review";
    card.hidden = inPopup; // 팝업에서는 슬라이드로 넘겨서 봅니다.
    [["div", "num", label], ["h3", "", title], ...lines].forEach(([tag, name, text]) => {
      const el = document.createElement(tag);
      el.className = name;
      el.textContent = text;
      card.appendChild(el);
    });
    cards.appendChild(card);
  }

  if (!list.length) {
    addCard("결과", "🎉 모두 맞혔어요!", [["p", "result", "틀린 문제가 없습니다."]]);
    return;
  }
  list.forEach(({ number, item, mine }, n) => {
    const lines = [
      ["p", "my-answer", `❌ 내가 고른 답: ${mine}`],
      ["p", "right-answer", `⭕ 정답: ${item.choices[item.answer]}`],
      ["p", "result", `해설: ${item.why}`]
    ];
    if (item.review) lines.push(["p", "result", `틀리기 쉬운 이유: ${item.review}`]);
    addCard(`오답풀이 ${n + 1}/${list.length} · 문제 ${number}`, item.q, lines);
  });
}

function buildCards() {
  const wrongList = [];
  solved = 0;
  correct = 0;
  cards.innerHTML = "";
  questions.forEach((item, i) => {
    const card = document.createElement("div");
    card.className = "quiz-card";
    card.innerHTML = `<div class="num">문제 ${i + 1}</div><h3></h3>`;
    card.querySelector("h3").textContent = item.q;
    const result = document.createElement("p");
    result.className = "result";
    result.setAttribute("aria-live", "polite");

    const buttons = item.choices.map((text, n) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      button.textContent = text;
      button.addEventListener("click", () => {
        buttons.forEach(b => b.disabled = true);
        buttons[item.answer].classList.add("correct");
        const right = n === item.answer;
        if (right) correct++;
        else {
          button.classList.add("wrong");
          wrongList.push({ number: i + 1, item, mine: text });
        }
        solved++;
        result.textContent = (right ? "⭕ 정답! " : "❌ 아쉬워요. ") + item.why;
        showScore();
        if (solved === questions.length) showReview(wrongList);
      });
      card.appendChild(button);
      return button;
    });

    card.appendChild(result);
    cards.appendChild(card);
  });
  showScore();
}

if (cards) {
  document.getElementById("reset").addEventListener("click", buildCards);
  buildCards();
}

// 배경 별
const canvas = document.getElementById("stars");
const ctx = canvas.getContext("2d");

function drawStars() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const count = Math.floor(canvas.width * canvas.height / 4000);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.8 + 0.2})`;
    ctx.beginPath();
    ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height,
            Math.random() * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

window.addEventListener("resize", drawStars);
drawStars();

// 태양계 페이지: 메뉴로 지구형 행성과 목성형 행성을 바꿔 보여 줍니다.
const panels = document.querySelectorAll("[data-panel]");
const tabs = document.querySelectorAll("[data-tab]");

function showPanel() {
  if (!panels.length) return;
  const id = location.hash === "#jovian" ? "jovian" : "terrestrial";
  // 문제 풀기(#quiz)로 이동할 때는 보고 있던 행성을 그대로 둡니다.
  if (location.hash === "#quiz") return;
  panels.forEach(panel => panel.hidden = panel.id !== id);
  tabs.forEach(tab => tab.setAttribute("aria-current", tab.dataset.tab === id));
  if (location.hash === "#" + id) document.getElementById(id).scrollIntoView();
}

window.addEventListener("hashchange", showPanel);
showPanel();

// 태양계 페이지: 행성 카드를 누르면 문제 팝업이 열립니다.
const popup = document.getElementById("quiz-popup");
if (popup) {
  const titles = { solar: "태양계", venus: "금성", earth: "지구", mars: "화성", jupiter: "목성", saturn: "토성", uranus: "천왕성", neptune: "해왕성" };
  document.querySelectorAll("[data-quiz-open]").forEach(card => {
    const open = () => {
      if (popup.open) return;
      const kind = card.dataset.quizOpen;
      questions = data.filter(item => item.topic === kind);
      document.getElementById("quiz-title").textContent = `📝 ${titles[kind]} 문제`;
      buildCards(); // 팝업을 열 때마다 처음부터 풉니다.
      showSlide(0);
      popup.classList.add("warp"); // 빛 효과
      popup.showModal();
      playPlanetSound();
      popup.scrollTop = 0;
    };
    card.addEventListener("click", open);
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
  });
  // 슬라이드: 한 번에 한 문제만 보여 줍니다.
  const prev = document.getElementById("prev");
  const next = document.getElementById("next");
  let current = 0;

  function updateNav() {
    const answered = cards.children[current].querySelector(".result").textContent !== "";
    const last = current === cards.children.length - 1;
    const total = questions.length;
    document.getElementById("page").textContent = current < total ? `${current + 1} / ${total}` : "결과";
    prev.disabled = current === 0;
    next.disabled = !answered || last;
    if (last) next.textContent = current < total ? "마지막 문제" : "끝";
    else if (current === total - 1) next.textContent = "오답풀이 보기 →";
    else next.textContent = current < total ? "다음 문제 →" : "다음 →";
  }

  function showSlide(index) {
    current = index;
    Array.from(cards.children).forEach((card, i) => card.hidden = i !== index);
    updateNav();
    popup.scrollTop = 0;
  }

  prev.addEventListener("click", () => showSlide(current - 1));
  next.addEventListener("click", () => showSlide(current + 1));
  cards.addEventListener("click", updateNav); // 답을 고르면 '다음' 버튼이 켜집니다.
  document.getElementById("reset").addEventListener("click", () => showSlide(0));

  popup.querySelector("[data-quiz-close]").addEventListener("click", () => popup.close());
  // 팝업 바깥(어두운 부분)을 눌러도 닫힙니다.
  popup.addEventListener("click", e => {
    const r = popup.getBoundingClientRect();
    const outside = e.target === popup && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (outside) popup.close();
  });
}

// 행성 효과음: 파일 없이 브라우저가 직접 소리를 만듭니다.
let audio;
function playPlanetSound() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audio = audio || new AudioContext();
  audio.resume();
  const now = audio.currentTime;

  // 한 음을 냅니다. from → to 로 음높이가 변합니다.
  function tone(type, from, to, start, length, volume) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now + start);
    osc.frequency.exponentialRampToValueAtTime(to, now + start + length);
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(volume, now + start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(now + start);
    osc.stop(now + start + length);
  }

  tone("sawtooth", 120, 900, 0, 0.45, 0.08);   // 솟아오르는 '슈웅'
  tone("sine", 1320, 1320, 0.35, 0.5, 0.15);   // 반짝이는 '띠링'
  tone("sine", 1980, 1980, 0.47, 0.6, 0.1);
}
