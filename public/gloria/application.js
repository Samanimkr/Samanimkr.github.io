"use strict";

const roles = {
  engineer: {
    title: "Founding Chemical Engineer",
    detail: "Department of Unexplained Chemistry",
    prompt: "The founder claims he can cook. Design an experiment to verify this. You control the menu and all results must be tasted.",
    note: "Lab coats optional. Second helpings must be documented."
  },
  trainer: {
    title: "Personal Trainer to the Founder",
    prompt: "The founder says he has one more rep in him. Do you believe him, make him prove it, or ask why he’s been resting for seven minutes?",
    note: "You may bill separately for the time spent negotiating squats."
  },
  italian: {
    title: "Head of Italian Communications",
    prompt: "Translate “I’d like to see you again” into Italian. The founder needs it for a strictly professional situation.",
    note: "The founder has been advised to trust his translator this time."
  },
  patatina: {
    title: "Personal Patatina to the Founder",
    prompt: "How long is the founder’s probation before he earns the right to call you patatina?",
    note: "Employee of the month is yours unless a second potato applies."
  }
};

const salaryNotes = {
  "1 weekly matcha": "Finance would like clarification on whether iced counts as a different line item.",
  "Monthly massage": "Finance has budgeted for one shoulder. The other is pending approval.",
  "A percentage of all the food the founder orders": "Legal is drafting a definition of “just one bite.”",
  "All of the above. I know my worth.": "Finance has escalated this to the founder. The founder folded immediately."
};

const byId = (id) => document.getElementById(id);
const displayName = "Gloria";
const form = byId("career-form");
const stages = [...form.querySelectorAll("[data-stage]")];
const stepLabels = [...form.querySelectorAll(".steps li")];
const assessment = byId("assessment");
const photoField = byId("photo");
const badgePhoto = byId("badge-image");
const previewPhoto = byId("preview-photo");
const sendStatus = byId("send-status");
const savedAssessments = new Map();

let stage = 0;
let selectedRole = "";
let photo = null;
let photoUrl = "";
let receiptUrl = "";
let receiptFile = null;
let receiptText = "";


document.querySelectorAll("[data-candidate]").forEach((element) => {
  element.textContent = displayName;
});
byId("badge-name").textContent = displayName;

function showStage(next, focusHeading = true) {
  stage = next;
  stages.forEach((section, index) => {
    section.hidden = index !== stage;
    section.querySelectorAll("input, textarea, button").forEach((field) => {
      field.disabled = index !== stage;
    });
  });
  stepLabels.forEach((label, index) => {
    if (stage === index) label.setAttribute("aria-current", "step");
    else label.removeAttribute("aria-current");
  });
  byId("sheet-number").textContent = stage === 3 ? "Review" : `Page ${stage + 1} of 3`;
  if (stage === 2 && photoSecret && !photo) byId("make-application").disabled = true;
  if (focusHeading) {
    const heading = stages[stage].querySelector("h2");
    byId("application").scrollIntoView({ block: "start" });
    heading.focus({ preventScroll: true });
  }
}

function chooseRole(key) {
  if (selectedRole) savedAssessments.set(selectedRole, assessment.value);
  const role = roles[key];
  selectedRole = key;
  assessment.value = savedAssessments.get(key) || "";
  assessment.setCustomValidity("");
  byId("assessment-question").textContent = role.prompt;
  byId("badge-role").textContent = role.title;
  byId("role-note").textContent = role.note;
}

form.addEventListener("change", (event) => {
  const { name, value } = event.target;
  if (name === "role") chooseRole(value);
  if (name === "salary") byId("salary-note").textContent = salaryNotes[value];
});
assessment.addEventListener("input", () => assessment.setCustomValidity(""));

form.querySelectorAll(".back").forEach((button) => {
  button.addEventListener("click", () => showStage(stage - 1));
});
byId("edit").addEventListener("click", () => showStage(2));

const potatoUpdates = [
  "Both finalists are you. Please act surprised.",
  "I’m a potato in a tie. This meeting could have been a text.",
  "The founder asked if this counts as making the first move.",
  "She approves all dessert expenditures."
];
let potatoUpdate = 0;
byId("ask-potato").addEventListener("click", () => {
  byId("potato-note").textContent = potatoUpdates[potatoUpdate];
  potatoUpdate = (potatoUpdate + 1) % potatoUpdates.length;
});

const hrFile = byId("hr-dialog");
byId("open-file").addEventListener("click", () => hrFile.showModal());
byId("close-file").addEventListener("click", () => hrFile.close());
hrFile.addEventListener("click", (event) => {
  if (event.target === hrFile) hrFile.close();
});

function replacePhoto(image, url) {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photo = image;
  photoUrl = url;
  [badgePhoto, previewPhoto].forEach((element) => {
    element.hidden = !image;
    if (image) element.src = url;
    else element.removeAttribute("src");
  });
  byId("placeholder-potato").hidden = Boolean(image);
  byId("remove-photo").hidden = !image;
}

const photoButton = byId("choose-photo");
const removeButton = byId("remove-photo");
const photoStatus = byId("photo-status");
const badgeStage = stages[2];
let photoSecret = null;

function lockPhotoStep(busy) {
  badgeStage.querySelectorAll("button").forEach(button => {
    button.disabled = busy;
  });
  photoField.disabled = busy;
}

async function photoAction(action, secret) {
  const response = await fetch("https://agenix-replies-95a32ff.vercel.app/api/photo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, secret }),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error("Photo service unavailable");
  return response.json();
}

async function fullSizeJpeg(image) {
  // Draw at native dimensions so the upload omits camera and location metadata.
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  try {
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0);
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.95));
    if (!jpeg || jpeg.size > 20 * 1024 * 1024) throw new Error("Photo too large");
    return jpeg;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

photoButton.addEventListener("click", () => photoField.click());
photoField.addEventListener("change", async () => {
  const file = photoField.files[0];
  if (!file || photoSecret) return;
  photoField.value = "";
  if (file.size > 20 * 1024 * 1024 || !/^image\/(jpeg|png|webp|heic|heif|avif|gif)$/i.test(file.type)) {
    photoStatus.textContent = "Choose a photo up to 20 MB, or keep the potato.";
    return;
  }
  lockPhotoStep(true);
  photoStatus.textContent = "Preparing full-size photo…";
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    const jpeg = await fullSizeJpeg(image);
    const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)),
      byte => byte.toString(16).padStart(2, "0")).join("");
    photoStatus.textContent = "Uploading full-size photo…";
    const { presignedUrl } = await photoAction("upload", secret);
    photoSecret = secret;
    const result = await fetch(presignedUrl, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg" },
      body: jpeg,
      referrerPolicy: "no-referrer",
      credentials: "omit",
      signal: AbortSignal.timeout(120000)
    });
    if (!result.ok) throw new Error("Upload failed");
    replacePhoto(image, url);
    photoButton.hidden = true;
    photoStatus.textContent = "Full-size photo saved to Samani’s private inbox. Remove it here to choose another.";
  } catch {
    URL.revokeObjectURL(url);
    if (photoSecret) {
      photoButton.hidden = true;
      removeButton.hidden = false;
      photoStatus.textContent = "Upload couldn’t be confirmed. Remove the upload before trying again.";
    } else {
      photoStatus.textContent = "Couldn’t prepare the upload. Try a smaller JPEG or keep the potato.";
    }
  } finally {
    lockPhotoStep(false);
    if (photoSecret && !photo) byId("make-application").disabled = true;
  }
});

removeButton.addEventListener("click", async () => {
  if (!photoSecret) return;
  lockPhotoStep(true);
  photoStatus.textContent = "Removing the private photo…";
  try {
    const result = await photoAction("remove", photoSecret);
    if (!result.removed) throw new Error("Removal failed");
    photoSecret = null;
    replacePhoto(null, "");
    photoButton.hidden = false;
    photoStatus.textContent = "Photo removed from private storage. The potato is back on duty.";
  } catch {
    photoStatus.textContent = "Couldn’t confirm removal. Please check your connection and try again.";
  } finally {
    lockPhotoStep(false);
    if (photoSecret && !photo) byId("make-application").disabled = true;
  }
});

function wrapLines(context, value, width) {
  const paragraphs = value.split(/\r?\n/);
  return paragraphs.flatMap((paragraph) => {
    const lines = [];
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const combined = line ? `${line} ${word}` : word;
      if (context.measureText(combined).width <= width) {
        line = combined;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const letter of Array.from(word)) {
        if (line && context.measureText(line + letter).width > width) {
          lines.push(line);
          line = "";
        }
        line += letter;
      }
    }
    lines.push(line);
    return lines;
  });
}

function drawPortrait(context, asset, x, y, size) {
  context.save();
  context.beginPath();
  context.roundRect(x, y, size, size, 13);
  context.clip();
  context.fillStyle = "#edb6ac";
  context.fillRect(x, y, size, size);
  if (asset) {
    const crop = Math.min(asset.naturalWidth, asset.naturalHeight);
    context.drawImage(
      asset, (asset.naturalWidth - crop) / 2, (asset.naturalHeight - crop) / 2,
      crop, crop, x, y, size, size
    );
  } else {
    const color = context.createRadialGradient(x + size * .42, y + size * .35, 4, x + size * .5, y + size * .49, size * .39);
    color.addColorStop(0, "#ffde9b");
    color.addColorStop(1, "#c57747");
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x + size * .5, y + size * .49, size * .27, size * .34, .22, 0, Math.PI * 2);
    context.fill();
    for (const offset of [.42, .61]) {
      context.fillStyle = "#39261c";
      context.beginPath();
      context.arc(x + size * offset, y + size * .47, size * .023, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = "#6b3428";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x + size * .515, y + size * .54, size * .053, 0, Math.PI);
    context.stroke();
  }
  context.restore();
}

async function createCard(data) {
  const canvas = document.createElement("canvas");
  canvas.width = 880;
  let context = canvas.getContext("2d");
  const fields = [
    ["TECHNICAL ASSESSMENT", data.assessment],
    ["SALARY EXPECTATIONS", data.salary],
    ["IN-PERSON INTERVIEW", data.availability]
  ];
  if (data.question) fields.push(["QUESTION FOR THE FOUNDER", data.question]);

  context.font = "26px system-ui, sans-serif";
  const layout = fields.map(([label, value]) => [label, wrapLines(context, value, 725)]);
  canvas.height = 355 + layout.reduce((height, [, lines]) => height + 50 + 37 * lines.length, 0) + 47;
  context = canvas.getContext("2d");
  context.fillStyle = "#f7f2dc";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#fffcf0";
  context.fillRect(32, 32, 816, canvas.height - 64);
  context.strokeStyle = "#26261c";
  context.lineWidth = 2;
  context.strokeRect(32, 32, 816, canvas.height - 64);
  context.fillStyle = "#303124";
  context.fillRect(32, 32, 816, 62);
  context.fillStyle = "#e2e989";
  context.font = 'bold 21px "Courier New", monospace';
  context.fillText("AGENIX  /  OFFICIAL JOB APPLICATION", 64, 71);
  drawPortrait(context, photo, 64, 119, 157);

  context.fillStyle = "#7c263d";
  context.font = 'bold 17px "Courier New", monospace';
  context.fillText("THE SHORTLIST", 248, 143);
  context.font = "48px Georgia, serif";
  context.fillStyle = "#26261c";
  context.fillText(displayName, 248, 198, 545);
  context.font = "24px system-ui, sans-serif";
  const roleName = data.role.detail ? `${data.role.title} · ${data.role.detail}` : data.role.title;
  wrapLines(context, roleName, 535).forEach((line, index) => context.fillText(line, 248, 232 + index * 31));

  let y = 309;
  for (const [label, lines] of layout) {
    context.strokeStyle = "#c9c0a0";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(64, y);
    context.lineTo(814, y);
    context.stroke();

    context.fillStyle = "#7c263d";
    context.font = 'bold 17px "Courier New", monospace';
    context.fillText(label, 64, y + 33);

    context.fillStyle = "#26261c";
    context.font = "26px system-ui, sans-serif";
    lines.forEach((line, index) => context.fillText(line, 64, y + 70 + index * 37));
    y += 50 + 37 * lines.length;
  }
  context.fillStyle = "#7c263d";
  context.font = "italic 23px Georgia, serif";
  context.fillText("HR recommends dessert.", 64, y + 37);
  const image = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!image) throw new Error("Could not prepare application image.");
  return new File([image], "agenix-application.png", { type: "image/png" });
}

function currentApplication() {
  const value = (name) => form.querySelector(`input[name="${name}"]:checked`).value;
  return {
    role: roles[selectedRole],
    assessment: assessment.value.trim(),
    salary: value("salary"),
    availability: value("availability"),
    question: byId("founder-question").value.trim()
  };
}

function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#d68ba0", "#e2e989", "#96683b", "#dac9f3", "#7c263d"];
  const pieces = Array.from({ length: 24 }, (_, index) => {
    const piece = document.createElement("div");
    piece.className = "confetti-bit";
    piece.style.setProperty("--left", `${Math.random() * 100}%`);
    piece.style.setProperty("--drift", `${Math.random() * 170 - 85}px`);
    piece.style.setProperty("--duration", `${1.1 + Math.random() * .8}s`);
    piece.style.setProperty("--delay", `${Math.random() * .3}s`);
    piece.style.setProperty("--color", colors[index % colors.length]);
    return piece;
  });
  byId("confetti").replaceChildren(...pieces);
  window.setTimeout(() => pieces.forEach((piece) => piece.remove()), 2400);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (stage === 3 || (stage === 2 && byId("make-application").disabled)) return;
  if (stage === 1 && !assessment.value.trim()) {
    assessment.setCustomValidity("Write an answer before continuing.");
    assessment.reportValidity();
    return;
  }
  if (stage < 2) {
    showStage(stage + 1);
    return;
  }

  const data = currentApplication();
  receiptText = [
    "AGENIX | OFFICIAL JOB APPLICATION",
    `Candidate: ${displayName}`,
    `Role: ${data.role.title}${data.role.detail ? ` · ${data.role.detail}` : ""}`,
    `Technical assessment: ${data.assessment}`,
    `Salary expectations: ${data.salary}`,
    `In-person interview: ${data.availability}`,
    data.question ? `Question for the founder: ${data.question}` : ""
  ].filter(Boolean).join("\n\n");
  const previousUrl = receiptUrl;
  const button = byId("make-application");
  button.disabled = true;
  receiptFile = null;
  const download = byId("download");
  const share = byId("share");
  const preview = byId("receipt-image");
  download.hidden = true;
  share.hidden = true;
  preview.hidden = true;
  byId("copy-fallback").hidden = true;
  try {
    receiptFile = await createCard(data);
    receiptUrl = URL.createObjectURL(receiptFile);
    download.href = receiptUrl;
    preview.src = receiptUrl;
    preview.hidden = false;
    const canShare = typeof navigator.share === "function" && navigator.canShare?.({ files: [receiptFile] });
    download.hidden = false;
    if (canShare) {
      share.hidden = false;
    }
    download.classList.replace("primary", "secondary");
    sendStatus.textContent = "";
  } catch {
    receiptUrl = "";
    sendStatus.textContent = "The image couldn’t be made on this browser. You can still copy and send your answers.";
  } finally {
    if (previousUrl) URL.revokeObjectURL(previousUrl);
  }
  byId("delivery-status").textContent = "";
  byId("deliver").hidden = !receiptFile || !receiptUrl;
  byId("send-title").nextElementSibling.hidden = !receiptUrl;
  share.classList.replace("primary", "secondary");
  showStage(3);
});

byId("share").addEventListener("click", async () => {
  if (!receiptFile) return;
  try {
    await navigator.share({ files: [receiptFile] });
    sendStatus.textContent = "You can also save a copy of the application image.";
  } catch (error) {
    if (error.name !== "AbortError") sendStatus.textContent = "Save the application image and attach it in chat.";
  }
});

byId("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(receiptText);
    sendStatus.textContent = "Answers copied. Paste them into your chat with the founder.";
  } catch {
    const fallback = byId("copy-fallback");
    fallback.value = receiptText;
    fallback.hidden = false;
    fallback.select();
    sendStatus.textContent = "Select and copy the answers below.";
  }
});

const preselected = form.querySelector('input[name="role"]:checked');
if (preselected) chooseRole(preselected.value);
showStage(0, false);


byId("deliver").addEventListener("click", async () => {
  const button = byId("deliver");
  const status = byId("delivery-status");
  if (!receiptFile || button.disabled) return;
  button.disabled = true;
  byId("edit").disabled = true;
  button.textContent = "Sending…";
  status.textContent = "";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch("https://agenix-replies-95a32ff.vercel.app/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: receiptFile,
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    if (!response.ok || !(await response.json()).saved) throw new Error("Delivery failed");
    byId("send-title").textContent = "Application received!";
    byId("send-title").nextElementSibling.textContent = "The founder has been asked to stop smiling and review your application objectively.";
    byId("sheet-number").textContent = "Submitted";
    status.textContent = "Your card was delivered to Samani’s private inbox.";
    button.hidden = true;
    byId("edit").hidden = true;
    byId("send-title").focus();
    celebrate();
  } catch {
    button.disabled = false;
    byId("edit").disabled = false;
    button.textContent = "Try sending again";
    status.textContent = "Delivery couldn’t be confirmed. Retry or send the card in chat.";
  } finally {
    clearTimeout(timeout);
  }
});
