const CLIENT_USERS_KEY = "ruler_client_users";
const CLIENT_SESSION_KEY = "ruler_client_session";

const loginForm = document.getElementById("clientLoginForm");
const registerForm = document.getElementById("clientRegisterForm");
const tabs = document.querySelectorAll("[data-client-mode]");
const title = document.getElementById("clientAuthTitle");
const subtitle = document.getElementById("clientAuthSubtitle");
const message = document.getElementById("clientAuthMessage");

function getClientUsers() {
  return JSON.parse(localStorage.getItem(CLIENT_USERS_KEY) || "[]");
}

function saveClientUsers(users) {
  localStorage.setItem(CLIENT_USERS_KEY, JSON.stringify(users));
}

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = `message ${type}`;
}

function switchMode(mode) {
  const loginMode = mode === "login";
  loginForm.classList.toggle("hidden", !loginMode);
  registerForm.classList.toggle("hidden", loginMode);
  tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.clientMode === mode));
  title.textContent = loginMode ? "Entre para agendar" : "Crie sua conta";
  subtitle.textContent = loginMode
    ? "Acesse sua conta e escolha seu serviço, dia e horário."
    : "Cadastre-se para marcar e acompanhar seus horários.";
  showMessage("");
}

tabs.forEach(tab => tab.addEventListener("click", () => switchMode(tab.dataset.clientMode)));

registerForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("clientRegisterName").value.trim();
  const phone = document.getElementById("clientRegisterPhone").value.trim();
  const email = document.getElementById("clientRegisterEmail").value.trim().toLowerCase();
  const password = document.getElementById("clientRegisterPassword").value;
  const confirmPassword = document.getElementById("clientRegisterConfirm").value;

  if (password !== confirmPassword) {
    showMessage("As senhas não coincidem.", "error");
    return;
  }

  const users = getClientUsers();
  if (users.some(user => user.email === email)) {
    showMessage("Este e-mail já possui cadastro.", "error");
    return;
  }

  users.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name,
    phone,
    email,
    password
  });

  saveClientUsers(users);
  registerForm.reset();
  switchMode("login");
  document.getElementById("clientLoginEmail").value = email;
  showMessage("Cadastro criado. Agora faça seu login.", "success");
});

loginForm.addEventListener("submit", event => {
  event.preventDefault();

  const email = document.getElementById("clientLoginEmail").value.trim().toLowerCase();
  const password = document.getElementById("clientLoginPassword").value;
  const remember = document.getElementById("clientRemember").checked;

  const user = getClientUsers().find(item => item.email === email && item.password === password);
  if (!user) {
    showMessage("E-mail ou senha incorretos.", "error");
    return;
  }

  const session = JSON.stringify({
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email
  });

  if (remember) localStorage.setItem(CLIENT_SESSION_KEY, session);
  else sessionStorage.setItem(CLIENT_SESSION_KEY, session);

  window.location.href = "cliente-painel.html";
});

if (localStorage.getItem(CLIENT_SESSION_KEY) || sessionStorage.getItem(CLIENT_SESSION_KEY)) {
  window.location.href = "cliente-painel.html";
}
