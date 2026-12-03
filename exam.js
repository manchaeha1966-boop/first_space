// 태양계 페이지: 수성 카드를 누르면 오른쪽에 CBT 모의고사가 열립니다.
(() => {
  const panel = document.getElementById("exam");
  const layout = document.querySelector(".layout");
  const body = document.getElementById("exam-body");
  const timer = document.getElementById("exam-timer");
  // '일반' 묶음을 뺀 태양계·행성 문제 전체를 출제합니다.
  const questions = (window.QUIZ_DATA || []).filter(item => item.topic !== "");
  const LIMIT = questions.length * 50; // 문제당 50초

  let answers, current, endTime, ticking, done, confirming;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text, onClick) {
    const node = el("button", className, text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  const clock = seconds => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const remaining = () => Math.max(0, Math.round((endTime - Date.now()) / 1000));

  function showStart() {
    clearInterval(ticking);
    answers = null;
    timer.textContent = clock(LIMIT);
    body.replaceChildren(
      el("p", "", `총 ${questions.length}문제 · 제한 시간 ${Math.ceil(LIMIT / 60)}분`),
      el("p", "result", "답은 제출하기 전까지 바꿀 수 있고, 채점 결과는 제출한 뒤에 나옵니다."),
      button("exam-main", "시험 시작", start)
    );
  }

  function start() {
    answers = Array(questions.length).fill(null);
    current = 0;
    done = false;
    confirming = false;
    endTime = Date.now() + LIMIT * 1000;
    ticking = setInterval(() => {
      timer.textContent = clock(remaining());
      if (remaining() === 0) submit();
    }, 500);
    timer.textContent = clock(LIMIT);
    render();
  }

  function move(index) {
    current = index;
    confirming = false;
    render();
  }

  function render() {
    const item = questions[current];
    const choices = item.choices.map((text, n) => {
      const choice = button("choice", `${"①②③④"[n]} ${text}`, () => {
        answers[current] = n;
        confirming = false;
        render();
      });
      choice.setAttribute("aria-pressed", answers[current] === n);
      return choice;
    });

    const prev = button("", "← 이전", () => move(current - 1));
    const next = button("", "다음 →", () => move(current + 1));
    prev.disabled = current === 0;
    next.disabled = current === questions.length - 1;
    const arrows = el("div", "exam-arrows");
    arrows.append(prev, el("span", "", `${current + 1} / ${questions.length}`), next);

    // 답안지: 번호를 누르면 그 문제로 이동합니다.
    const sheet = el("div", "exam-sheet");
    questions.forEach((_, i) => {
      const number = button(answers[i] === null ? "" : "marked", i + 1, () => move(i));
      if (i === current) number.setAttribute("aria-current", "true");
      sheet.appendChild(number);
    });

    const blank = answers.filter(a => a === null).length;
    const send = button("exam-main", confirming ? `안 푼 문제 ${blank}개 · 한 번 더 누르면 제출` : "답안 제출", () => {
      if (blank && !confirming) { confirming = true; render(); }
      else submit();
    });

    // 왼쪽은 문제, 오른쪽은 답안 표기란
    const question = el("div", "exam-question");
    question.append(el("div", "exam-num", `문제 ${current + 1}`), el("h3", "", item.q), ...choices, arrows);
    const side = el("div", "exam-side");
    side.append(el("p", "result", `답안 표기란 (${questions.length - blank}/${questions.length})`), sheet);
    const columns = el("div", "exam-columns");
    columns.append(question, side);
    body.replaceChildren(columns, send);
  }

  function submit() {
    if (done) return;
    done = true;
    clearInterval(ticking);
    const correct = questions.filter((item, i) => answers[i] === item.answer).length;
    const score = Math.round(correct / questions.length * 100);
    const nodes = [
      el("p", "exam-score", `${score}점`),
      el("p", "", `${questions.length}문제 중 ${correct}개 정답 · 걸린 시간 ${clock(LIMIT - remaining())}`),
      button("exam-main", "다시 응시", showStart)
    ];
    questions.forEach((item, i) => {
      if (answers[i] === item.answer) return;
      const card = el("div", "quiz-card review");
      card.append(
        el("div", "num", `오답 · 문제 ${i + 1}`),
        el("h3", "", item.q),
        el("p", "my-answer", `❌ 내가 고른 답: ${answers[i] === null ? "안 풂" : item.choices[answers[i]]}`),
        el("p", "right-answer", `⭕ 정답: ${item.choices[item.answer]}`),
        el("p", "result", `해설: ${item.why}`)
      );
      if (item.review) card.appendChild(el("p", "result", `틀리기 쉬운 이유: ${item.review}`));
      nodes.push(card);
    });
    body.replaceChildren(...nodes);
    panel.scrollTop = 0;
  }

  function open() {
    if (!panel.hidden) { panel.scrollIntoView({ block: "nearest" }); return; }
    panel.hidden = false;
    layout.classList.remove("single");
    showStart();
    playPlanetSound();
    panel.scrollIntoView({ block: "nearest" });
  }

  function close() {
    clearInterval(ticking);
    panel.hidden = true;
    layout.classList.add("single");
  }

  document.querySelectorAll("[data-exam-open]").forEach(card => {
    card.addEventListener("click", open);
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
  });
  document.getElementById("exam-close").addEventListener("click", close);
})();
