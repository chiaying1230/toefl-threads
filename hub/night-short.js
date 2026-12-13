(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const trigger = byId("night-short-open");
  const dialog = byId("night-short-dialog");
  const player = byId("night-short-player");
  const video = byId("night-short-video");
  const practice = byId("night-short-practice");
  const question = byId("night-short-question");
  const challenge = byId("night-short-quiz");
  const back = byId("night-short-back");
  const close = byId("night-short-close");
  const feedback = byId("night-short-feedback");
  const options = [...practice.querySelectorAll("[data-word]")];

  function loadPlayer() {
    if (player.firstElementChild) return;
    const iframe = document.createElement("iframe");
    iframe.title = "唐詩英文 EP.01｜李白《靜夜思》";
    iframe.src = "https://www.youtube-nocookie.com/embed/m51awZIYyD8?autoplay=0&playsinline=1";
    iframe.allow = "encrypted-media; picture-in-picture; fullscreen";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allowFullscreen = true;
    player.append(iframe);
  }
  function resetQuiz() {
    feedback.textContent = "";
    for (const option of options) option.removeAttribute("data-result");
  }
  trigger.addEventListener("click", () => {
    if (typeof dialog.showModal !== "function") {
      location.assign("https://www.youtube.com/shorts/m51awZIYyD8");
      return;
    }
    if (dialog.open) return;
    practice.hidden = true;
    video.hidden = false;
    resetQuiz();
    dialog.showModal();
    loadPlayer();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    player.replaceChildren();
    trigger.focus({ preventScroll: true });
  });
  challenge.addEventListener("click", () => {
    player.replaceChildren();
    video.hidden = true;
    practice.hidden = false;
    resetQuiz();
    question.focus();
  });
  back.addEventListener("click", () => {
    practice.hidden = true;
    video.hidden = false;
    loadPlayer();
    challenge.focus();
  });
  for (const option of options) {
    option.addEventListener("click", () => {
      resetQuiz();
      const word = option.dataset.word;
      option.dataset.result = word === "moonlight" ? "correct" : "retry";
      if (word === "moonlight") {
        feedback.textContent = "答對了！moonlight 是月光：moon（月亮）＋ light（光）。";
      } else {
        feedback.textContent = word === "midnight"
          ? "midnight 是午夜。這裡問的是月亮照下來的光，再試一次。"
          : "lamplight 是燈光。這裡的光是從月亮來的，再試一次。";
      }
    });
  }
})();
