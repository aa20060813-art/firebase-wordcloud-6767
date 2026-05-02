import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  addDoc,
  collection,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  projectId: "project-7083294507972618343",
  appId: "1:452441533650:web:9c9b080a17065627c0510b",
  storageBucket: "project-7083294507972618343.firebasestorage.app",
  apiKey: "AIzaSyDA4kI8SKHqRGDGSaXHf-0A6ASRnW_utZE",
  authDomain: "project-7083294507972618343.firebaseapp.com",
  messagingSenderId: "452441533650"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const wordsRef = collection(db, "wordcloud_words");

const form = document.querySelector("#word-form");
const input = document.querySelector("#word-input");
const statusEl = document.querySelector("#status");
const cloudEl = document.querySelector("#word-cloud");

const palette = ["#0f766e", "#be3455", "#2563eb", "#9a6700", "#7c3aed", "#0f172a", "#c2410c"];

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = normalizeWord(input.value);

  if (!text) {
    setStatus("請先輸入一個詞語");
    input.focus();
    return;
  }

  form.querySelector("button").disabled = true;
  setStatus("送出中...");

  try {
    await addDoc(wordsRef, {
      text,
      createdAt: serverTimestamp()
    });
    input.value = "";
    setStatus(`已加入「${text}」`);
  } catch (error) {
    setStatus(`寫入失敗：${error.message}`);
  } finally {
    form.querySelector("button").disabled = false;
    input.focus();
  }
});

onSnapshot(wordsRef, (snapshot) => {
  const counts = new Map();

  snapshot.forEach((doc) => {
    const data = doc.data();
    const value = normalizeWord(data.text || data.message || "");
    if (value) {
      counts.set(value, (counts.get(value) || 0) + 1);
    }
  });

  renderCloud([...counts.entries()]);
  setStatus(`已同步 ${snapshot.size} 筆資料`);
}, (error) => {
  setStatus(`讀取失敗：${error.message}`);
});

function normalizeWord(value) {
  return String(value).trim().replace(/\s+/g, " ").slice(0, 24);
}

function renderCloud(entries) {
  cloudEl.innerHTML = "";

  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "正在等待第一個詞語";
    cloudEl.append(empty);
    return;
  }

  const sorted = entries.sort((a, b) => b[1] - a[1]).slice(0, 70);
  const max = Math.max(...sorted.map(([, count]) => count));

  sorted.forEach(([text, count], index) => {
    const word = document.createElement("span");
    const point = cloudPoint(index, sorted.length);
    const size = 22 + Math.round((count / max) * 58);

    word.className = "word";
    word.textContent = text;
    word.title = `${text}：${count}`;
    word.style.left = `${point.x}%`;
    word.style.top = `${point.y}%`;
    word.style.setProperty("--word-size", `${size}px`);
    word.style.setProperty("--word-color", palette[index % palette.length]);
    cloudEl.append(word);
  });
}

function cloudPoint(index, total) {
  if (index === 0) {
    return { x: 50, y: 50 };
  }

  const angle = index * 137.508;
  const radius = 7 + (index / Math.max(total - 1, 1)) * 38;
  const radians = angle * Math.PI / 180;

  return {
    x: clamp(50 + Math.cos(radians) * radius * 1.12, 10, 90),
    y: clamp(50 + Math.sin(radians) * radius * 0.78, 12, 88)
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function setStatus(message) {
  statusEl.textContent = message;
}
