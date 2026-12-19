// Multiple Timers App
// Each timer owns its own interval and is removed when stopped.

const timerForm = document.getElementById("timerForm");
const hoursInput = document.getElementById("hours");
const minutesInput = document.getElementById("minutes");
const secondsInput = document.getElementById("seconds");
const timerList = document.getElementById("timerList");
const emptyMessage = document.getElementById("emptyMessage");
const toggleTimersButton = document.getElementById("toggleTimers");
const timersSection = document.getElementById("timersSection");
const statusMessage = document.getElementById("statusMessage");

let nextTimerId = 1;
const timers = new Map();

function formatTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(" : ");
}

function updateEmptyMessage() {
  emptyMessage.hidden = timers.size !== 0;
}

function playAlarm() {
  // Browser audio is generated locally; no audio file or library is needed.
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    gain.gain.setValueAtTime(0.18, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.7);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.7);
    oscillator.onended = () => audioContext.close();
  } catch (error) {
    console.warn("Audio alert could not be played:", error);
  }
}

function removeTimer(timerId) {
  const timer = timers.get(timerId);
  if (!timer) return;

  clearInterval(timer.intervalId);
  timer.card.remove();
  timers.delete(timerId);
  updateEmptyMessage();
}

function finishTimer(timer) {
  clearInterval(timer.intervalId);
  timer.intervalId = null;
  timer.completed = true;

  timer.card.classList.add("completed");
  timer.card.innerHTML = `
    <div class="timer-alert">
      <strong>Timer is Up!</strong>
      <button class="dismiss-button" type="button">Stop</button>
    </div>
  `;

  timer.card.querySelector(".dismiss-button").addEventListener("click", () => {
    removeTimer(timer.id);
  });

  playAlarm();
}

function tickTimer(timer) {
  const secondsLeft = Math.max(0, Math.ceil((timer.endTime - Date.now()) / 1000));

  if (secondsLeft <= 0) {
    finishTimer(timer);
    return;
  }

  timer.timeDisplay.textContent = formatTime(secondsLeft);
}

function createTimer(totalSeconds) {
  const timerId = nextTimerId++;

  const card = document.createElement("article");
  card.className = "timer-card";

  const label = document.createElement("span");
  label.className = "timer-label";
  label.textContent = "Time Left";

  const timeDisplay = document.createElement("strong");
  timeDisplay.className = "time-remaining";
  timeDisplay.textContent = formatTime(totalSeconds);

  const stopButton = document.createElement("button");
  stopButton.className = "stop-button";
  stopButton.type = "button";
  stopButton.textContent = "Stop";
  stopButton.setAttribute("aria-label", "Stop this timer");

  card.append(label, timeDisplay, stopButton);
  timerList.appendChild(card);

  const timer = {
    id: timerId,
    card,
    timeDisplay,
    endTime: Date.now() + totalSeconds * 1000,
    intervalId: null,
    completed: false
  };

  stopButton.addEventListener("click", () => removeTimer(timerId));

  timers.set(timerId, timer);
  updateEmptyMessage();

  timer.intervalId = setInterval(() => tickTimer(timer), 250);
  tickTimer(timer);
}

timerForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const hours = Number(hoursInput.value || 0);
  const minutes = Number(minutesInput.value || 0);
  const seconds = Number(secondsInput.value || 0);

  const fieldsAreValid =
    Number.isInteger(hours) &&
    Number.isInteger(minutes) &&
    Number.isInteger(seconds) &&
    hours >= 0 && hours <= 99 &&
    minutes >= 0 && minutes <= 59 &&
    seconds >= 0 && seconds <= 59;

  const totalSeconds = hours * 3600 + minutes * 60 + seconds;

  if (!fieldsAreValid) {
    statusMessage.textContent = "Enter valid values (hours 0–99, minutes/seconds 0–59).";
    return;
  }

  if (totalSeconds <= 0) {
    statusMessage.textContent = "Please enter a time greater than 00 : 00 : 00.";
    return;
  }

  createTimer(totalSeconds);
  statusMessage.textContent = "";
  hoursInput.value = "";
  minutesInput.value = "";
  secondsInput.value = "";
  hoursInput.focus();
});

toggleTimersButton.addEventListener("click", () => {
  const isExpanded = toggleTimersButton.getAttribute("aria-expanded") === "true";
  timersSection.hidden = isExpanded;
  toggleTimersButton.setAttribute("aria-expanded", String(!isExpanded));
  toggleTimersButton.textContent = isExpanded ? "Open Timers" : "Close Timers";
});

updateEmptyMessage();
