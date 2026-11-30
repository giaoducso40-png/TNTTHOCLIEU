/* =========================================================
   HỌC LIỆU SỐ LV03 — LOGIC TƯƠNG TÁC
   ========================================================= */

"use strict";

const STORAGE_KEY = "lv03-hoclieu-v2";
const LESSON_COUNT = 4;

/* Ranh giới sư phạm theo khung hình và chữ trong bốn video gốc.
   startEnd: trước khi xuất hiện dữ kiện mới; extraStart: bắt đầu dữ kiện mới;
   extraEnd: trước đoạn kết (nếu có). Xem README để biết mức xác minh. */
const VIDEO_CONFIG = {
  KB1: { startEnd: 38.8, extraStart: 39, extraEnd: 78.851 },
  KB2: { startEnd: 59.7, extraStart: 60, extraEnd: 108.011 },
  KB3: { startEnd: 131.5, extraStart: 132, extraEnd: 155.467 },
  KB4: { startEnd: 61.5, extraStart: 62, extraEnd: 89, endingStart: 89, endingEnd: 96 }
};

const defaultState = {
  completed: [],
  lessonSteps: { "1": 1, "2": 1, "3": 1, "4": 1 },
  theme: "light",
  fontSize: "normal",
  sound: false,
  celebrated: false
};

let state = loadState();
let activeLesson = 0;
let activeStep = 0;
let toastTimer = null;

document.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  setupLoadingScreen();
  setupImageFallbacks();
  setupRevealAnimations();
  setupSmoothNavigation();
  setupToolbar();
  setupLessons();
  setupCompetencyCards();
  setupWorksheet();
  setupProgressObserver();
  setupCelebration();
  applySavedPreferences();
  restoreProgress();
  setupSegmentedVideos();
  updateProgressUI();
}

/* ---------- Trạng thái và lưu tiến trình ---------- */
function loadState() {
  try {
    const old = JSON.parse(localStorage.getItem("lv03-hoclieu-v1"));
    if (old) {
      localStorage.removeItem("lv03-hoclieu-v1");
      if (!localStorage.getItem(STORAGE_KEY)) {
        return { ...structuredClone(defaultState),
          theme: old.theme === "dark" ? "dark" : "light",
          fontSize: ["small", "normal", "large"].includes(old.fontSize) ? old.fontSize : "normal",
          sound: Boolean(old.sound) };
      }
    }
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return structuredClone(defaultState);
    return {
      ...structuredClone(defaultState),
      ...saved,
      completed: Array.isArray(saved.completed) ? saved.completed.filter((n) => Number.isInteger(n) && n >= 1 && n <= LESSON_COUNT) : [],
      lessonSteps: Object.fromEntries(Object.keys(defaultState.lessonSteps).map((key) => [key, Math.min(4, Math.max(1, Number(saved.lessonSteps?.[key]) || 1))]))
    };
  } catch (_error) {
    return structuredClone(defaultState);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_error) {
    showToast("Trình duyệt chưa lưu được tiến trình.");
  }
}

function restoreProgress() {
  document.querySelectorAll(".lesson-card").forEach((lesson) => {
    const lessonNumber = Number(lesson.dataset.lesson);
    const maxStep = state.completed.includes(lessonNumber) ? 4 : Number(state.lessonSteps[String(lessonNumber)] || 1);
    unlockThroughStep(lesson, maxStep, false);
    if (state.completed.includes(lessonNumber)) markLessonComplete(lessonNumber, false);
    if (lessonNumber === 4 && state.completed.includes(4)) lesson.querySelector(".ending-block").hidden = false;
  });
}

function unlockThroughStep(lesson, maxStep, shouldOpen) {
  lesson.querySelectorAll(".step").forEach((step) => {
    const stepNumber = Number(step.dataset.step);
    if (stepNumber <= maxStep) step.classList.remove("locked");
    else step.classList.add("locked");
    if (shouldOpen && stepNumber === maxStep) step.open = true;
  });
}

/* ---------- Màn hình tải ---------- */
function setupLoadingScreen() {
  const screen = document.getElementById("loading-screen");
  const ring = screen?.querySelector(".loading-ring");
  if (!screen || !ring) return;
  const startedAt = performance.now();
  const duration = 680;

  function animateLoading(now) {
    const progress = Math.min(100, ((now - startedAt) / duration) * 100);
    ring.style.setProperty("--loading", `${progress}%`);
    if (progress < 100) requestAnimationFrame(animateLoading);
  }
  requestAnimationFrame(animateLoading);
  window.setTimeout(() => screen.classList.add("is-hidden"), duration);
  window.setTimeout(() => screen.remove(), duration + 280);
}

/* ---------- Ảnh dự phòng ---------- */
function setupImageFallbacks() {
  document.querySelectorAll("img").forEach((image) => {
    image.addEventListener("error", () => {
      image.removeAttribute("src");
      image.classList.add("image-fallback");
      image.style.background = "linear-gradient(135deg, #ffe3cb, #fff3bd)";
      image.style.borderRadius = "18px";
      image.style.minHeight = image.classList.contains("scene-image") ? "220px" : "72px";
    }, { once: true });
  });
}

/* ---------- Hiện dần khi cuộn ---------- */
function setupRevealAnimations() {
  const elements = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -45px" });
  elements.forEach((element) => observer.observe(element));
}

/* ---------- Điều hướng ---------- */
function setupSmoothNavigation() {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: motionBehavior(), block: "start" });
      if (target.classList.contains("lesson-card")) {
        activeLesson = Number(target.dataset.lesson);
        activeStep = 1;
        updateProgressUI();
      }
    });
  });
}

function motionBehavior() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/* ---------- Thanh công cụ ---------- */
function setupToolbar() {
  const themeButton = document.getElementById("theme-toggle");
  const soundButton = document.getElementById("sound-toggle");
  const fontDown = document.getElementById("font-down");
  const fontUp = document.getElementById("font-up");
  const shareButton = document.getElementById("share-btn");

  themeButton?.addEventListener("click", () => {
    state.theme = document.body.classList.toggle("dark") ? "dark" : "light";
    updateThemeButton();
    saveState();
  });

  soundButton?.addEventListener("click", () => {
    state.sound = !state.sound;
    updateSoundButton();
    saveState();
    if (state.sound) playDing();
    showToast(state.sound ? "Đã bật âm báo" : "Đã tắt âm báo");
  });

  fontDown?.addEventListener("click", () => setFontSize(state.fontSize === "large" ? "normal" : "small"));
  fontUp?.addEventListener("click", () => setFontSize(state.fontSize === "small" ? "normal" : "large"));

  shareButton?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Đã sao chép địa chỉ trang");
    } catch (_error) {
      const text = document.createElement("textarea");
      text.value = window.location.href;
      text.style.position = "fixed";
      text.style.opacity = "0";
      document.body.appendChild(text);
      text.select();
      const copied = document.execCommand("copy");
      text.remove();
      showToast(copied ? "Đã sao chép địa chỉ trang" : "Em có thể sao chép địa chỉ trên thanh trình duyệt.");
    }
  });
}

function applySavedPreferences() {
  document.body.classList.toggle("dark", state.theme === "dark");
  setFontSize(state.fontSize, false);
  updateThemeButton();
  updateSoundButton();
}

function updateThemeButton() {
  const button = document.getElementById("theme-toggle");
  if (!button) return;
  const dark = document.body.classList.contains("dark");
  button.textContent = dark ? "☀️" : "🌙";
  button.setAttribute("aria-pressed", String(dark));
  button.setAttribute("aria-label", dark ? "Bật chế độ sáng" : "Bật chế độ tối");
}

function updateSoundButton() {
  const button = document.getElementById("sound-toggle");
  if (!button) return;
  button.textContent = state.sound ? "🔔" : "🔇";
  button.setAttribute("aria-pressed", String(state.sound));
  button.setAttribute("aria-label", state.sound ? "Tắt âm thanh" : "Bật âm thanh");
}

function setFontSize(size, persist = true) {
  const safeSize = ["small", "normal", "large"].includes(size) ? size : "normal";
  document.body.classList.toggle("font-small", safeSize === "small");
  document.body.classList.toggle("font-large", safeSize === "large");
  state.fontSize = safeSize;
  if (persist) {
    saveState();
    showToast(safeSize === "large" ? "Đã tăng cỡ chữ" : safeSize === "small" ? "Đã giảm cỡ chữ" : "Cỡ chữ mặc định");
  }
}

/* ---------- Logic 4 bước của bài học ---------- */
function setupLessons() {
  document.querySelectorAll(".lesson-card").forEach((lesson) => {
    const lessonNumber = Number(lesson.dataset.lesson);

    lesson.querySelectorAll(".step").forEach((step) => {
      step.addEventListener("toggle", () => {
        if (step.open && step.classList.contains("locked")) step.open = false;
        if (step.open) {
          activeLesson = lessonNumber;
          activeStep = Number(step.dataset.step);
          updateProgressUI();
        }
      });
      step.querySelector("summary")?.addEventListener("click", (event) => {
        if (step.classList.contains("locked")) {
          event.preventDefault();
          showToast("Em hoàn thành bước trước rồi hãy xem tiếp.");
        }
      });
    });

    const thinkingCheck = lesson.querySelector(".thinking-check");
    const thinkingButton = lesson.querySelector(".confirm-thinking");
    const response = lesson.querySelector(".student-response");
    const updateThinking = () => { if (thinkingButton) thinkingButton.disabled = !(thinkingCheck?.checked && response?.value.trim()); };
    thinkingCheck?.addEventListener("change", updateThinking);
    response?.addEventListener("input", updateThinking);
    thinkingButton?.addEventListener("click", () => {
      const feedback = thinkingButton.parentElement.querySelector(".inline-feedback");
      if (!thinkingCheck?.checked) return;
      if (response && !response.value.trim()) {
        feedback.textContent = "Em hãy viết câu trả lời trước khi xác nhận.";
        response.focus();
        return;
      }
      feedback.textContent = "Đã ghi câu trả lời. Em có thể xem dữ kiện mới.";
      thinkingButton.disabled = true;
      unlockLessonStep(lesson, 3);
      playDing();
    });

    lesson.querySelectorAll(".video-action").forEach((button) => {
      button.addEventListener("click", () => {
        const segment = button.dataset.videoAction;
        const video = button.closest(".step-content")?.querySelector(`video[data-segment="${segment}"]`);
        playSegment(video, true);
      });
    });
    lesson.querySelectorAll(".replay-segment").forEach((button) => button.addEventListener("click", () => {
      playSegment(button.closest(".step-content")?.querySelector("video"), true);
    }));

    lesson.querySelectorAll(".decision-toggle button").forEach((button) => {
      button.addEventListener("click", () => selectDecision(lesson, button));
    });

    lesson.querySelector(".revision-response")?.addEventListener("input", () => validateCompletion(lesson));
    lesson.querySelector(".complete-lesson")?.addEventListener("click", () => completeLesson(lesson));
  });
}

function unlockLessonStep(lesson, stepNumber) {
  const lessonNumber = Number(lesson.dataset.lesson);
  const step = lesson.querySelector(`.step[data-step="${stepNumber}"]`);
  if (!step) return;
  step.classList.remove("locked");
  step.open = true;
  state.lessonSteps[String(lessonNumber)] = Math.max(Number(state.lessonSteps[String(lessonNumber)] || 1), stepNumber);
  saveState();
  activeLesson = lessonNumber;
  activeStep = stepNumber;
  updateProgressUI();
  window.setTimeout(() => step.scrollIntoView({ behavior: motionBehavior(), block: "center" }), 80);
}

function selectDecision(lesson, selectedButton) {
  lesson.querySelectorAll(".decision-toggle button").forEach((button) => button.classList.toggle("is-selected", button === selectedButton));
  const revisionBox = lesson.querySelector(".revision-box");
  if (revisionBox) revisionBox.hidden = false;
  lesson.dataset.decision = selectedButton.dataset.decision;
  validateCompletion(lesson);
}

function validateCompletion(lesson) {
  const button = lesson.querySelector(".complete-lesson");
  const revision = lesson.querySelector(".revision-response");
  const hasDecision = Boolean(lesson.dataset.decision);
  if (button) button.disabled = !(hasDecision && Boolean(revision?.value.trim()));
}

function completeLesson(lesson) {
  const lessonNumber = Number(lesson.dataset.lesson);
  const feedback = lesson.querySelector('[data-step="4"] .inline-feedback');
  if (!lesson.dataset.decision) return;
  if (!lesson.querySelector(".revision-response")?.value.trim()) return;
  if (!state.completed.includes(lessonNumber)) state.completed.push(lessonNumber);
  state.completed.sort((a, b) => a - b);
  state.lessonSteps[String(lessonNumber)] = 4;
  saveState();
  markLessonComplete(lessonNumber, true);
  if (feedback) feedback.textContent = "Đã ghi cách làm cuối cùng và lí do.";
  if (lessonNumber === 4) lesson.querySelector(".ending-block").hidden = false;
  playDing();
  updateProgressUI();
  if (state.completed.length === LESSON_COUNT && !state.celebrated && lessonNumber !== 4) {
    state.celebrated = true;
    saveState();
    window.setTimeout(openCelebration, 450);
  }
}

function markLessonComplete(lessonNumber, announce) {
  const station = document.querySelector(`.station[data-lesson="${lessonNumber}"]`);
  if (station) {
    station.classList.add("is-complete");
    const status = station.querySelector(".station-status");
    if (status) {
      status.textContent = "✓";
      status.setAttribute("aria-label", "Đã hoàn thành");
    }
  }
  const button = document.querySelector(`#lesson-${lessonNumber} .complete-lesson`);
  if (button) {
    button.textContent = "Đã hoàn thành";
    button.disabled = true;
  }
  if (announce) showToast(`Đã hoàn thành bài ${lessonNumber}`);
}

/* ---------- Video HTML5: nguồn chỉ tải khi người học mở đoạn tương ứng ---------- */
function segmentBounds(video) {
  const config = VIDEO_CONFIG[video.dataset.videoId];
  if (!config) return [0, 0];
  if (video.dataset.segment === "start") return [0, config.startEnd];
  if (video.dataset.segment === "continue") return [config.extraStart, config.extraEnd];
  return [config.endingStart, config.endingEnd];
}

function videoFeedback(video, message) {
  const status = (video.closest(".ending-block") || video.closest(".media-column") || video.closest(".step-content"))?.querySelector(".video-feedback");
  if (status) status.textContent = message;
}

function displayTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = (seconds - minutes * 60).toFixed(3).replace(/\.?0+$/, "").padStart(2, "0");
  return `${minutes}:${remainder.replace(".", ",")}`;
}

function setupSegmentedVideos() {
  document.querySelectorAll("video[data-video-id]").forEach((video) => {
    const [start, end] = segmentBounds(video);
    const lesson = video.closest(".lesson-card");
    let furthest = start;
    if (video.dataset.segment !== "ending") videoFeedback(video, `Video tự dừng ở ${displayTime(end)} để em trả lời.`);
    video.addEventListener("loadedmetadata", () => {
      if (start > 0) video.currentTime = start;
    });
    video.addEventListener("seeking", () => {
      if (video.currentTime < start - .08) video.currentTime = start;
      if (video.currentTime > Math.min(end, furthest + .75)) video.currentTime = furthest;
    });
    video.addEventListener("timeupdate", () => {
      if (!video.seeking && video.currentTime <= furthest + 1) furthest = Math.max(furthest, video.currentTime);
      if (video.currentTime < end - .16) return;
      video.pause();
      if (video.currentTime > end) video.currentTime = end;
      const segment = video.dataset.segment;
      if (segment === "start" && lesson.querySelector('[data-step="2"]').classList.contains("locked")) {
        videoFeedback(video, "Video đã dừng. Em hãy viết câu trả lời của mình.");
        unlockLessonStep(lesson, 2);
      } else if (segment === "continue" && lesson.querySelector('[data-step="4"]').classList.contains("locked")) {
        videoFeedback(video, "Đã xem xong dữ kiện mới. Em hãy viết cách làm cuối cùng và lí do.");
        unlockLessonStep(lesson, 4);
      } else if (segment === "ending" && state.completed.length === LESSON_COUNT && !state.celebrated) {
        state.celebrated = true;
        saveState();
        openCelebration();
      }
    });
    video.addEventListener("play", () => {
      document.querySelectorAll("video").forEach((other) => { if (other !== video) other.pause(); });
    });
    video.addEventListener("error", () => {
      videoFeedback(video, "Video chưa tải được. Kiểm tra mạng rồi phát lại.");
    });
  });
}

function playSegment(video, restart = false) {
  if (!video) return;
  const segment = video.dataset.segment;
  const lesson = video.closest(".lesson-card");
  if (segment === "continue" && lesson.querySelector('[data-step="3"]').classList.contains("locked")) return;
  if (segment === "ending" && !state.completed.includes(Number(lesson.dataset.lesson))) return;
  const [start] = segmentBounds(video);
  const source = video.querySelector("source");
  if (!source.src && source.dataset.src) source.src = source.dataset.src;
  if (video.readyState === 0) {
    video.preload = "metadata";
    video.load();
  }
  if (restart) {
    if (video.readyState >= 1) video.currentTime = start;
    else video.addEventListener("loadedmetadata", () => { video.currentTime = start; }, { once: true });
  }
  video.play().catch(() => videoFeedback(video, "Em hãy nhấn nút phát trên video."));
}

/* ---------- Theo dõi bài và bước hiện tại ---------- */
function setupProgressObserver() {
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    activeLesson = Number(visible.target.dataset.lesson);
    const openStep = visible.target.querySelector(".step[open]");
    activeStep = Number(openStep?.dataset.step || state.lessonSteps[String(activeLesson)] || 1);
    updateProgressUI();
  }, { threshold: [0.15, 0.35, 0.55] });
  document.querySelectorAll(".lesson-card").forEach((lesson) => observer.observe(lesson));
}

function updateProgressUI() {
  const label = document.getElementById("tracker-label");
  const fill = document.getElementById("tracker-fill");
  const completed = state.completed.length;
  let percent = (completed / LESSON_COUNT) * 100;
  if (activeLesson) percent = Math.max(percent, (((activeLesson - 1) * 4 + Math.max(activeStep, 1)) / (LESSON_COUNT * 4)) * 100);
  if (fill) fill.style.width = `${Math.min(100, percent)}%`;
  if (label) label.textContent = activeLesson ? `Bài ${activeLesson}/${LESSON_COUNT}, bước ${Math.max(activeStep, 1)}/4. Đã xong ${completed}/${LESSON_COUNT}` : completed ? `Đã xong ${completed}/${LESSON_COUNT} bài` : "Chưa bắt đầu bài học";
  document.querySelectorAll(".station").forEach((station) => station.classList.toggle("is-current", Number(station.dataset.lesson) === activeLesson));
}

/* ---------- Thẻ năng lực lật 3D ---------- */
function setupCompetencyCards() {
  document.querySelectorAll(".competency-card").forEach((card) => {
    card.addEventListener("click", () => {
      const flipped = card.classList.toggle("is-flipped");
      card.setAttribute("aria-expanded", String(flipped));
    });
  });
}

/* ---------- Phiếu học tập ---------- */
function setupWorksheet() {
  const form = document.getElementById("worksheet-form");
  document.getElementById("print-worksheet")?.addEventListener("click", () => window.print());
  document.getElementById("clear-worksheet")?.addEventListener("click", () => {
    if (!form) return;
    const hasContent = Array.from(form.querySelectorAll("input, textarea")).some((field) => field.value.trim());
    if (hasContent && !window.confirm("Xóa nội dung đã viết trong phiếu?")) return;
    form.reset();
    showToast("Đã xóa nội dung phiếu.");
  });
  document.getElementById("reset-progress")?.addEventListener("click", resetAllProgress);
}

function resetAllProgress() {
  if (!window.confirm("Đặt lại tiến trình bốn bài học? Câu trả lời đang viết trên trang sẽ mất.")) return;
  const preferences = { theme: state.theme, fontSize: state.fontSize, sound: state.sound };
  state = { ...structuredClone(defaultState), ...preferences };
  saveState();
  window.location.reload();
}

/* ---------- Ăn mừng ---------- */
function setupCelebration() {
  const modal = document.getElementById("celebration");
  modal?.querySelector(".celebration-close")?.addEventListener("click", closeCelebration);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) closeCelebration();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal && !modal.hidden) closeCelebration();
  });
}

function openCelebration() {
  const modal = document.getElementById("celebration");
  const layer = document.getElementById("confetti-layer");
  if (!modal || !layer) return;
  layer.replaceChildren();
  const colors = ["#FF6B35", "#FFC233", "#4ECB71", "#9B5DE5", "#F15BB5"];
  for (let index = 0; index < 32; index += 1) {
    const piece = document.createElement("i");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[index % colors.length];
    piece.style.animationDelay = `${Math.random() * .7}s`;
    piece.style.animationDuration = `${2.2 + Math.random() * .8}s`;
    piece.style.setProperty("--drift", `${-120 + Math.random() * 240}px`);
    layer.appendChild(piece);
  }
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  modal.querySelector(".celebration-close")?.focus();
}

function closeCelebration() {
  const modal = document.getElementById("celebration");
  if (!modal) return;
  modal.hidden = true;
  document.body.style.overflow = "";
}

/* ---------- Âm thanh nhẹ bằng Web Audio, mặc định tắt ---------- */
function playDing() {
  if (!state.sound) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + .15);
    gain.gain.setValueAtTime(.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.08, context.currentTime + .02);
    gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .35);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + .36);
    oscillator.addEventListener("ended", () => context.close());
  } catch (_error) {
    state.sound = false;
    updateSoundButton();
  }
}

/* ---------- Toast ---------- */
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2800);
}
