const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const storeKey = "todos.v1";

let state = {
  todos: [],
  filter: "all"
};

function load() {
  try {
    const raw = localStorage.getItem(storeKey);
    if (raw) state = JSON.parse(raw);
  } catch {}
  render();
}

function save() {
  localStorage.setItem(storeKey, JSON.stringify(state));
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function addTodo(text) {
  const t = text.trim();
  if (!t) return;
  state.todos.unshift({ id: uid(), text: t, done: false, createdAt: Date.now() });
  save();
  $("#new-input").value = "";
  render();
}

function toggle(id) {
  const t = state.todos.find(x => x.id === id);
  if (t) t.done = !t.done;
  save();
  render();
}

function remove(id) {
  state.todos = state.todos.filter(x => x.id !== id);
  save();
  render();
}

function startEdit(li, id) {
  li.classList.add("editing");
  const input = $(".edit-input", li);
  input.value = state.todos.find(x => x.id === id).text;
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

function commitEdit(li, id) {
  const input = $(".edit-input", li);
  const v = input.value.trim();
  if (!v) { remove(id); return; }
  const t = state.todos.find(x => x.id === id);
  if (t) t.text = v;
  li.classList.remove("editing");
  save();
  render();
}

function clearCompleted() {
  state.todos = state.todos.filter(x => !x.done);
  save();
  render();
}

function toggleAll() {
  const allDone = state.todos.every(t => t.done);
  state.todos.forEach(t => t.done = !allDone);
  save();
  render();
}

function setFilter(f) {
  state.filter = f;
  $$(".filter").forEach(b => b.classList.toggle("active", b.dataset.filter === f));
  render();
}

function filteredTodos() {
  if (state.filter === "active") return state.todos.filter(t => !t.done);
  if (state.filter === "completed") return state.todos.filter(t => t.done);
  return state.todos;
}

function leftCount() {
  return state.todos.filter(t => !t.done).length;
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "todos.json";
  a.click();
  URL.revokeObjectURL(url);
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (Array.isArray(data.todos)) {
        state.todos = data.todos.map(t => ({ id: t.id || uid(), text: String(t.text||""), done: !!t.done, createdAt: t.createdAt || Date.now() }));
        state.filter = ["all","active","completed"].includes(data.filter) ? data.filter : "all";
        save();
        render();
      }
    } catch {}
  };
  reader.readAsText(file);
}

function itemTemplate(t) {
  const li = document.createElement("li");
  li.className = "item" + (t.done ? " done" : "");
  li.dataset.id = t.id;

  const cb = document.createElement("label");
  cb.className = "cb";
  cb.innerHTML = `<input type="checkbox" ${t.done?"checked":""}><span></span>`;

  const text = document.createElement("div");
  text.className = "text";
  text.textContent = t.text;

  const editInput = document.createElement("input");
  editInput.className = "edit-input";
  editInput.type = "text";

  const actions = document.createElement("div");
  actions.className = "actions";
  const editBtn = document.createElement("button");
  editBtn.className = "btn";
  editBtn.textContent = "Edit";
  const delBtn = document.createElement("button");
  delBtn.className = "btn danger";
  delBtn.textContent = "Delete";

  actions.append(editBtn, delBtn);
  li.append(cb, text, actions, editInput);

  cb.addEventListener("click", e => {
    e.preventDefault();
    toggle(t.id);
  });

  editBtn.addEventListener("click", () => startEdit(li, t.id));
  delBtn.addEventListener("click", () => remove(t.id));

  editInput.addEventListener("keydown", e => {
    if (e.key === "Enter") commitEdit(li, t.id);
    if (e.key === "Escape") { li.classList.remove("editing"); }
  });
  editInput.addEventListener("blur", () => {
    if (li.classList.contains("editing")) commitEdit(li, t.id);
  });

  return li;
}

function render() {
  const list = $("#list");
  list.innerHTML = "";
  filteredTodos().forEach(t => list.appendChild(itemTemplate(t)));
  $("#left-count").textContent = leftCount() + " left";
}

function bindUI() {
  $("#add-btn").addEventListener("click", () => addTodo($("#new-input").value));
  $("#new-input").addEventListener("keydown", e => {
    if (e.key === "Enter") addTodo(e.target.value);
  });
  $$(".filter").forEach(b => b.addEventListener("click", () => setFilter(b.dataset.filter)));
  $("#clear-completed").addEventListener("click", clearCompleted);
  $("#toggle-all").addEventListener("click", toggleAll);
  $("#export-json").addEventListener("click", exportJSON);
  $("#import-json").addEventListener("change", e => {
    const f = e.target.files[0];
    if (f) importJSON(f);
    e.target.value = "";
  });
}

bindUI();
load();
