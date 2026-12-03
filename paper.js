// 시험지 페이지: 전체 문제를 한 장에 보여 주고 오른쪽에 답안을 표기합니다.
(() => {
  // '일반' 묶음을 뺀 태양계·행성 문제를 출제합니다. (수성 CBT 모의고사와 같은 범위)
  const questions = (window.QUIZ_DATA || []).filter(item => item.topic !== "");
  const LIMIT = questions.length * 50; // 문제당 50초
  const MARKS = "①②③④";
  const $ = id => document.getElementById(id);
  const answers = Array(questions.length).fill(null);
  const picks = questions.map(() => []); // 문제별 [시험지 보기, 표기란 칸]
  let endTime = null, ticking = null, done = false, confirming = false;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const clock = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const remaining = () => endTime === null ? LIMIT : Math.max(0, Math.round((endTime - Date.now()) / 1000));

  // 첫 답을 고르는 순간부터 시간이 갑니다.
  function startClock() {
    if (endTime !== null) return;
    endTime = Date.now() + LIMIT * 1000;
    ticking = setInterval(() => {
      $("paper-timer").textContent = clock(remaining());
      if (remaining() === 0) submit();
    }, 500);
  }

  function choose(i, n) {
    if (done) return;
    startClock();
    answers[i] = n;
    confirming = false;
    $("paper-submit").textContent = "답안 제출";
    picks[i].forEach(buttons => buttons.forEach((b, k) => b.setAttribute("aria-pressed", k === n)));
  }

  function choiceButton(className, text, label, i, n) {
    const b = el("button", className, text);
    b.type = "button";
    b.setAttribute("aria-pressed", "false");
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", () => choose(i, n));
    return b;
  }

  questions.forEach((item, i) => {
    const li = el("li", "paper-item");
    li.id = `q${i + 1}`;
    li.appendChild(el("h3", "", `${i + 1}. ${item.q}`));
    const onPaper = item.choices.map((text, n) => choiceButton("paper-choice", `${MARKS[n]} ${text}`, "", i, n));
    li.append(...onPaper);
    $("paper").appendChild(li);

    const row = el("div", "omr-row");
    const number = el("a", "", i + 1);
    number.href = `#q${i + 1}`;
    const bubbles = item.choices.map((_, n) => choiceButton("bubble", n + 1, `${i + 1}번 문제 ${n + 1}번 보기`, i, n));
    row.append(number, ...bubbles);
    $("omr-rows").appendChild(row);
    picks[i] = [onPaper, bubbles];
  });

  function submit() {
    if (done) return;
    done = true;
    clearInterval(ticking);
    let correct = 0;
    questions.forEach((item, i) => {
      const right = answers[i] === item.answer;
      if (right) correct++;
      picks[i].forEach(buttons => {
        buttons.forEach(b => b.disabled = true);
        buttons[item.answer].classList.add("correct");
        if (!right && answers[i] !== null) buttons[answers[i]].classList.add("wrong");
      });
      const li = $(`q${i + 1}`);
      li.appendChild(el("p", right ? "right-answer" : "my-answer", right ? "⭕ 정답" : answers[i] === null ? "❌ 안 풂" : "❌ 오답"));
      li.appendChild(el("p", "result", `해설: ${item.why}`));
      if (!right && item.review) li.appendChild(el("p", "result", `틀리기 쉬운 이유: ${item.review}`));
    });
    const score = Math.round(correct / questions.length * 100);
    $("paper-result").textContent = `${score}점 · ${questions.length}문제 중 ${correct}개 정답`;
    const button = $("paper-submit");
    button.textContent = "다시 응시";
    $("paper-result").scrollIntoView({ block: "center" });
  }

  $("paper-submit").addEventListener("click", () => {
    if (done) { location.href = "paper.html"; return; }
    const blank = answers.filter(a => a === null).length;
    if (blank && !confirming) {
      confirming = true;
      $("paper-submit").textContent = `안 푼 문제 ${blank}개 · 한 번 더 누르면 제출`;
    } else submit();
  });

  $("paper-summary").textContent = `총 ${questions.length}문제 · 제한 시간 ${Math.ceil(LIMIT / 60)}분 · 첫 답을 고르면 시간이 시작됩니다`;
  $("paper-timer").textContent = clock(LIMIT);
})();
