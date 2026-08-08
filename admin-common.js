var adminSession = null;
window.adminReady = (async () => {
  if (!window.RulerSupabase) {
    location.href = "login.html";
    return null;
  }

  const { data, error } = await window.RulerSupabase.client.auth.getSession();
  if (error || !data?.session?.user) {
    location.href = "login.html";
    return null;
  }

  const user = data.session.user;
  const isPrimaryAdmin = String(user.email || "").toLowerCase() === "rulerbarbershop@gmail.com";
  const role = isPrimaryAdmin ? "admin" : (user.user_metadata?.role || "funcionario");
  adminSession = {
    id: user.id,
    name: user.user_metadata?.name || user.email?.split("@")[0] || "Administrador",
    email: user.email || "",
    role
  };

  window.adminSession = adminSession;
  const nameEl = document.getElementById("userName");
  if (nameEl) nameEl.textContent = adminSession.name;

  if (role !== "admin") {
    document.querySelectorAll('[data-admin-nav="func"],.admin-only-card').forEach(el => el.remove());
    if (location.pathname.endsWith("funcionarios.html")) location.href = "painel.html";
  }

  return adminSession;
})();

document.getElementById("logoutBtn")?.addEventListener("click", async () => {
  try { await window.RulerSupabase?.client.auth.signOut(); } catch (_) {}
  localStorage.removeItem("ruler_admin_remember");
  location.href = "login.html";
});

function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));}
function digits(v){return String(v??"").replace(/\D/g,"");}
