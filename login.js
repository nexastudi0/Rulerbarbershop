const form = document.getElementById("loginForm");
const msg = document.getElementById("authMessage");
const remember = document.getElementById("rememberMe");

function show(text, css = "") {
  msg.textContent = text;
  msg.className = `message ${css}`;
}

async function redirectIfLogged() {
  if (!window.RulerSupabase) return;
  const { data } = await window.RulerSupabase.client.auth.getSession();
  if (data?.session) location.href = "painel.html";
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  show("Entrando...");
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  try {
    const { data, error } = await window.RulerSupabase.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data?.session) throw new Error("Sessão não iniciada.");
    localStorage.setItem("ruler_admin_remember", remember.checked ? "1" : "0");
    location.href = "painel.html";
  } catch (error) {
    console.error(error);
    show("E-mail ou senha incorretos, ou acesso não autorizado.", "error");
  }
});

redirectIfLogged();
