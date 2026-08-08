const NOTIFIED_KEY = "ruler_late_notifications";
const LATE_MINUTES = 10;

const tbody = document.getElementById("appointmentTableBody");
const empty = document.getElementById("appointmentsEmpty");
const filter = document.getElementById("appointmentFilterDate");
const count = document.getElementById("appointmentCount");
const lateCount = document.getElementById("lateAppointmentCount");
const notificationButton = document.getElementById("enableNotifications");
let appointmentsCache = [];
let loading = false;

function fd(date) {
  if (!date) return "";
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function appointmentDateTime(item) {
  if (!item.date || !item.time) return null;
  const [year, month, day] = item.date.split("-").map(Number);
  const [hour, minute] = item.time.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function minutesLate(item, now = new Date()) {
  const scheduled = appointmentDateTime(item);
  if (!scheduled) return 0;
  return Math.floor((now.getTime() - scheduled.getTime()) / 60000);
}

function isLate(item, now = new Date()) {
  return item.status === "confirmado" && minutesLate(item, now) >= LATE_MINUTES;
}

function statusInfo(item, now = new Date()) {
  if (item.status === "nao_compareceu") return { label: "Não compareceu", css: "nao-compareceu" };
  if (item.status === "concluido") return { label: "Concluído", css: "concluido" };
  if (item.status === "em_atendimento") return { label: "Em atendimento", css: "em-atendimento" };
  if (item.status === "cancelado") return { label: "Cancelado", css: "cancelado" };
  if (isLate(item, now)) return { label: `Atrasado ${minutesLate(item, now)} min`, css: "atrasado" };
  return { label: "Confirmado", css: "confirmado" };
}

function actionButtons(item) {
  if (item.status === "cancelado" || item.status === "nao_compareceu" || item.status === "concluido") {
    return `<button class="action-btn edit" data-act="delete" data-id="${item.id}">Excluir</button>`;
  }
  if (item.status === "em_atendimento") {
    return `<button class="action-btn success" data-act="complete" data-id="${item.id}">Concluir</button>
      <button class="action-btn edit" data-act="delete" data-id="${item.id}">Excluir</button>`;
  }
  return `<button class="action-btn success" data-act="arrived" data-id="${item.id}">Cliente chegou</button>
    <button class="action-btn no-show" data-act="no-show" data-id="${item.id}">Não veio</button>
    <button class="action-btn delete" data-act="cancel" data-id="${item.id}">Cancelar</button>
    <button class="action-btn edit" data-act="delete" data-id="${item.id}">Excluir</button>`;
}

function render() {
  const now = new Date();
  const selectedDate = filter?.value || "";
  const items = appointmentsCache
    .filter(item => !selectedDate || item.date === selectedDate)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  tbody.innerHTML = "";
  if (count) count.textContent = items.length;
  if (lateCount) lateCount.textContent = appointmentsCache.filter(item => isLate(item, now)).length;
  if (empty) empty.style.display = items.length ? "none" : "block";

  items.forEach(item => {
    const info = statusInfo(item, now);
    const row = document.createElement("tr");
    row.className = info.css === "atrasado" ? "appointment-row-late" : info.css === "nao-compareceu" ? "appointment-row-no-show" : "";
    row.innerHTML = `
      <td><strong>${fd(item.date)}</strong><br><span class="client-email">${escapeHtml(item.time)}</span>${info.css === "atrasado" ? '<div class="late-warning">⚠ Cliente atrasado</div>' : ""}</td>
      <td><div class="client-name">${escapeHtml(item.clientName)}</div><div class="client-email">${escapeHtml(item.clientEmail || "")}</div></td>
      <td>${escapeHtml(item.service)}${item.price ? `<br><span class="client-email">R$ ${Number(item.price).toFixed(2).replace(".", ",")}</span>` : ""}</td>
      <td><a href="https://wa.me/55${digits(item.clientPhone)}" target="_blank" rel="noopener">${escapeHtml(item.clientPhone)}</a></td>
      <td><span class="admin-status ${info.css}">${info.label}</span></td>
      <td><div class="table-actions">${actionButtons(item)}</div></td>`;
    tbody.appendChild(row);
  });

  notifyLateAppointments(appointmentsCache, now);
}

async function refresh() {
  if (loading || !window.RulerSupabase) return;
  loading = true;
  try {
    appointmentsCache = await window.RulerSupabase.getAdminAppointments();
    render();
  } catch (error) {
    console.error("Erro ao carregar agendamentos:", error);
    if (empty) {
      empty.style.display = "block";
      empty.textContent = "Não foi possível carregar os agendamentos. Verifique sua conexão e faça login novamente.";
    }
  } finally {
    loading = false;
  }
}

function notifyLateAppointments(items, now) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const notified = JSON.parse(localStorage.getItem(NOTIFIED_KEY) || "[]");
  let changed = false;
  items.filter(item => isLate(item, now)).forEach(item => {
    const key = `${item.id}:${item.date}:${item.time}`;
    if (notified.includes(key)) return;
    new Notification("Cliente atrasado — Ruler Barbershop", {
      body: `${item.clientName} está ${minutesLate(item, now)} minutos atrasado para ${item.service}.`,
      icon: "logo-ruler.jpg",
      tag: key
    });
    notified.push(key);
    changed = true;
  });
  if (changed) localStorage.setItem(NOTIFIED_KEY, JSON.stringify(notified));
}

function updateNotificationButton() {
  if (!notificationButton) return;
  if (!("Notification" in window)) {
    notificationButton.textContent = "Notificações indisponíveis";
    notificationButton.disabled = true;
  } else if (Notification.permission === "granted") {
    notificationButton.textContent = "Notificações ativadas";
    notificationButton.disabled = true;
  } else if (Notification.permission === "denied") {
    notificationButton.textContent = "Notificações bloqueadas";
    notificationButton.disabled = true;
  } else {
    notificationButton.textContent = "Ativar notificações";
  }
}

notificationButton?.addEventListener("click", async () => {
  const permission = await Notification.requestPermission();
  updateNotificationButton();
  if (permission === "granted") render();
});

filter?.addEventListener("change", render);
document.getElementById("clearAppointmentFilter")?.addEventListener("click", () => {
  filter.value = "";
  render();
});

tbody?.addEventListener("click", async event => {
  const button = event.target.closest("[data-act]");
  if (!button) return;
  const item = appointmentsCache.find(entry => entry.id === button.dataset.id);
  if (!item) return;

  const action = button.dataset.act;
  try {
    button.disabled = true;
    if (action === "arrived") {
      await window.RulerSupabase.updateAppointment(item.id, { status: "em_atendimento" });
    } else if (action === "complete") {
      await window.RulerSupabase.updateAppointment(item.id, { status: "concluido" });
    } else if (action === "no-show") {
      if (!confirm(`Marcar ${item.clientName} como não compareceu?`)) return;
      await window.RulerSupabase.updateAppointment(item.id, { status: "nao_compareceu" });
    } else if (action === "cancel") {
      if (!confirm("Cancelar este agendamento?")) return;
      await window.RulerSupabase.updateAppointment(item.id, { status: "cancelado" });
    } else if (action === "delete") {
      if (!confirm("Excluir definitivamente este registro?")) return;
      await window.RulerSupabase.deleteAppointment(item.id);
    }
    await refresh();
  } catch (error) {
    console.error(error);
    alert("Não foi possível salvar a alteração no banco online.");
  } finally {
    button.disabled = false;
  }
});

updateNotificationButton();
window.adminReady?.then(session => {
  if (!session) return;
  refresh();
  setInterval(refresh, 15000);
});
