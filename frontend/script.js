const totalFramesInput = document.getElementById("totalFrames");
const windowSizeInput = document.getElementById("windowSize");
const timeoutMsInput = document.getElementById("timeoutMs");
const lostFramesInput = document.getElementById("lostFrames");
const lostAcksInput = document.getElementById("lostAcks");
const startBtn = document.getElementById("startBtn");
const stepBtn = document.getElementById("stepBtn");
const resetBtn = document.getElementById("resetBtn");
const senderFrames = document.getElementById("senderFrames");
const receiverFrames = document.getElementById("receiverFrames");
const packetLayer = document.getElementById("packetLayer");
const eventLog = document.getElementById("eventLog");
const baseValue = document.getElementById("baseValue");
const nextValue = document.getElementById("nextValue");
const expectedValue = document.getElementById("expectedValue");
const statusValue = document.getElementById("statusValue");

let state;
let timer = null;

function parseLossList(value) {
  return value
    .split(/[,\s]+/)
    .map((item) => Number.parseInt(item, 10))
    .filter((item) => Number.isInteger(item) && item > 0);
}

function createState() {
  const totalFrames = clamp(Number.parseInt(totalFramesInput.value, 10), 1, 30);
  const windowSize = clamp(Number.parseInt(windowSizeInput.value, 10), 1, totalFrames);
  const timeoutMs = clamp(Number.parseInt(timeoutMsInput.value, 10), 300, 5000);

  totalFramesInput.value = totalFrames;
  windowSizeInput.value = windowSize;
  timeoutMsInput.value = timeoutMs;

  return {
    totalFrames,
    windowSize,
    timeoutMs,
    lostFrames: parseLossList(lostFramesInput.value),
    lostAcks: parseLossList(lostAcksInput.value),
    base: 1,
    nextFrame: 1,
    expectedFrame: 1,
    senderStatus: Array(totalFrames + 1).fill("pending"),
    receiverStatus: Array(totalFrames + 1).fill("pending"),
    completed: false,
    logCount: 0
  };
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

function consumeLoss(list, frame) {
  const index = list.indexOf(frame);
  if (index === -1) {
    return false;
  }
  list.splice(index, 1);
  return true;
}

function renderFrames() {
  senderFrames.innerHTML = "";
  receiverFrames.innerHTML = "";

  for (let frame = 1; frame <= state.totalFrames; frame += 1) {
    const senderFrame = document.createElement("div");
    senderFrame.className = `frame ${state.senderStatus[frame]}`;
    senderFrame.textContent = frame;

    if (frame >= state.base && frame < state.base + state.windowSize) {
      senderFrame.classList.add("in-window");
    }

    const receiverFrame = document.createElement("div");
    receiverFrame.className = `frame ${state.receiverStatus[frame]}`;
    receiverFrame.textContent = frame;

    senderFrames.appendChild(senderFrame);
    receiverFrames.appendChild(receiverFrame);
  }

  baseValue.textContent = state.base <= state.totalFrames ? state.base : "Done";
  nextValue.textContent = state.nextFrame <= state.totalFrames ? state.nextFrame : "Done";
  expectedValue.textContent = state.expectedFrame <= state.totalFrames ? state.expectedFrame : "Done";
}

function logEvent(message) {
  state.logCount += 1;
  const item = document.createElement("li");
  item.textContent = message;
  eventLog.prepend(item);
}

function animatePacket(text, type = "data") {
  const packet = document.createElement("div");
  packet.className = `packet ${type}`;
  packet.textContent = text;
  packetLayer.appendChild(packet);
  window.setTimeout(() => packet.remove(), 760);
}

function sendWindowFrames() {
  let sentAny = false;

  while (state.nextFrame < state.base + state.windowSize && state.nextFrame <= state.totalFrames) {
    state.senderStatus[state.nextFrame] = "sent";
    animatePacket(`Frame ${state.nextFrame}`);
    logEvent(`Sender sends frame ${state.nextFrame}.`);
    state.nextFrame += 1;
    sentAny = true;
  }

  return sentAny;
}

function stepSimulation() {
  if (state.completed) {
    return;
  }

  sendWindowFrames();

  if (consumeLoss(state.lostFrames, state.base)) {
    state.senderStatus[state.base] = "lost";
    animatePacket(`Frame ${state.base}`, "lost");
    logEvent(`Frame ${state.base} is lost. Receiver keeps expecting frame ${state.expectedFrame}.`);
    timeoutAndRetransmit(`Timeout for frame ${state.base}. Sender goes back to frame ${state.base}.`);
    renderFrames();
    return;
  }

  state.receiverStatus[state.base] = "received";
  logEvent(`Receiver accepts frame ${state.base}.`);
  state.expectedFrame = state.base + 1;

  if (consumeLoss(state.lostAcks, state.base)) {
    animatePacket(`ACK ${state.base}`, "ack lost");
    logEvent(`ACK ${state.base} is lost.`);
    timeoutAndRetransmit(`Timeout waiting for ACK ${state.base}. Sender retransmits from frame ${state.base}.`);
    renderFrames();
    return;
  }

  animatePacket(`ACK ${state.base}`, "ack");
  logEvent(`Receiver sends cumulative ACK ${state.base}. Sender slides the window.`);
  state.senderStatus[state.base] = "acked";
  state.base += 1;

  if (state.base > state.totalFrames) {
    state.completed = true;
    statusValue.textContent = "Complete";
    stopAutoRun();
    logEvent(`All ${state.totalFrames} frames delivered successfully.`);
  } else {
    statusValue.textContent = "Running";
  }

  renderFrames();
}

function timeoutAndRetransmit(message) {
  statusValue.textContent = "Timeout";
  logEvent(message);

  for (let frame = state.base; frame < state.nextFrame; frame += 1) {
    if (state.senderStatus[frame] !== "acked") {
      state.senderStatus[frame] = "pending";
    }
  }

  state.nextFrame = state.base;
}

function startAutoRun() {
  if (timer || state.completed) {
    return;
  }

  statusValue.textContent = "Running";
  stepSimulation();
  timer = window.setInterval(stepSimulation, state.timeoutMs);
}

function stopAutoRun() {
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
}

function resetSimulation() {
  stopAutoRun();
  state = createState();
  eventLog.innerHTML = "";
  packetLayer.innerHTML = "";
  statusValue.textContent = "Ready";
  renderFrames();
  logEvent("Simulation reset.");
}

startBtn.addEventListener("click", startAutoRun);
stepBtn.addEventListener("click", () => {
  stopAutoRun();
  statusValue.textContent = "Stepping";
  stepSimulation();
});
resetBtn.addEventListener("click", resetSimulation);

[totalFramesInput, windowSizeInput, timeoutMsInput, lostFramesInput, lostAcksInput].forEach((input) => {
  input.addEventListener("change", resetSimulation);
});

resetSimulation();
