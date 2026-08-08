const CLIENT_SESSION_KEY = "ruler_client_session";
const APPOINTMENTS_KEY = "ruler_appointments";

const session = JSON.parse(
  localStorage.getItem(CLIENT_SESSION_KEY) ||
  sessionStorage.getItem(CLIENT_SESSION_KEY) ||
  "null"
);

if (!session) {
  window.location.href = "cliente-login.html";
}

const OPENING_HOURS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "13:30", "14:00", "14:30", "15:00", "15:30", "16:00",
  "16:30", "17:00", "17:30", "18:00"
];

const bookingDate = document.getElementById("bookingDate");
const bookingTime = document.getElementById("bookingTime");
const timeSlots = document.getElementById("timeSlots");
const bookingForm = document.getElementById("bookingForm");
const bookingSummary = document.getElementById("bookingSummary");
const bookingMessage = document.getElementById("bookingMessage");
const myBookingsList = document.getElementById("myBookingsList");

document.getElementById("clientUserName").textContent = session?.name?.split(" ")[0] || "Cliente";

function getAppointments() {
  return window.RulerAppointments ? window.RulerAppointments.get() : JSON.parse(localStorage.getItem(APPOINTMENTS_KEY) || "[]");
}

function saveAppointments(items) {
  if (window.RulerAppointments) window.RulerAppointments.save(items);
  else localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(items));
}

function getSelectedService() {
  const input = document.querySelector('input[name="bookingService"]:checked');
  if (!input) return null;
  return {
    name: input.value,
    price: Number(input.dataset.price),
    duration: Number(input.dataset.duration)
  };
}

function localDateString(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().split("T")[0];
}

const calendarDays = document.getElementById("calendarDays");
const calendarMonthLabel = document.getElementById("calendarMonthLabel");
const calendarPrev = document.getElementById("calendarPrev");
const calendarNext = document.getElementById("calendarNext");

const today = new Date();
let calendarView = new Date(today.getFullYear(), today.getMonth(), 1);

function toDateValue(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function renderCalendar() {
  const year = calendarView.getFullYear();
  const month = calendarView.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const previousMonthDays = new Date(year, month, 0).getDate();
  const todayValue = localDateString();

  calendarMonthLabel.textContent = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric"
  }).format(calendarView).replace(/^./, letter => letter.toUpperCase());

  calendarDays.innerHTML = "";

  for (let index = 0; index < 42; index++) {
    let dayNumber;
    let cellMonth = month;
    let cellYear = year;
    let outside = false;

    if (index < firstDay) {
      dayNumber = previousMonthDays - firstDay + index + 1;
      cellMonth = month - 1;
      outside = true;
    } else if (index >= firstDay + daysInMonth) {
      dayNumber = index - firstDay - daysInMonth + 1;
      cellMonth = month + 1;
      outside = true;
    } else {
      dayNumber = index - firstDay + 1;
    }

    if (cellMonth < 0) { cellMonth = 11; cellYear--; }
    if (cellMonth > 11) { cellMonth = 0; cellYear++; }

    const value = toDateValue(cellYear, cellMonth, dayNumber);
    const dateObject = new Date(cellYear, cellMonth, dayNumber);
    const past = value < todayValue;
    const sunday = dateObject.getDay() === 0;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = dayNumber;
    button.dataset.date = value;

    if (outside) button.classList.add("outside");
    if (value === todayValue) button.classList.add("today");
    if (value === bookingDate.value) button.classList.add("selected");
    if (past || sunday) {
      button.disabled = true;
      button.classList.add(sunday ? "closed" : "past");
      button.title = sunday ? "Fechado aos domingos" : "Data indisponível";
    } else {
      button.addEventListener("click", () => {
        bookingDate.value = value;
        renderCalendar();
        renderTimeSlots();
      });
    }

    calendarDays.appendChild(button);
  }

  const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  calendarPrev.disabled = calendarView <= currentMonthStart;
}

calendarPrev.addEventListener("click", () => {
  calendarView = new Date(calendarView.getFullYear(), calendarView.getMonth() - 1, 1);
  renderCalendar();
});

calendarNext.addEventListener("click", () => {
  calendarView = new Date(calendarView.getFullYear(), calendarView.getMonth() + 1, 1);
  renderCalendar();
});

renderCalendar();

function isSunday(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).getDay() === 0;
}

async function renderTimeSlots() {
  const date = bookingDate.value;
  bookingTime.value = "";

  if (!date) {
    timeSlots.innerHTML = '<p class="slot-hint">Selecione uma data para ver os horários.</p>';
    updateSummary();
    return;
  }

  if (isSunday(date)) {
    timeSlots.innerHTML = '<p class="slot-hint">A barbearia não atende aos domingos. Escolha outro dia.</p>';
    updateSummary();
    return;
  }

  timeSlots.innerHTML = '<p class="slot-hint">Carregando horários disponíveis...</p>';
  let occupied = [];
  try {
    occupied = window.RulerSupabase
      ? await window.RulerSupabase.occupied(date)
      : getAppointments().filter(item => item.date === date && item.status !== "cancelado").map(item => item.time);
  } catch (error) {
    console.error("Erro ao consultar horários:", error);
    timeSlots.innerHTML = '<p class="slot-hint">Não foi possível consultar a agenda online. Tente novamente.</p>';
    updateSummary();
    return;
  }

  timeSlots.innerHTML = "";
  OPENING_HOURS.forEach(time => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "time-slot";
    button.textContent = time;

    if (occupied.includes(time)) {
      button.disabled = true;
      button.title = "Horário já reservado";
    } else {
      button.addEventListener("click", () => {
        document.querySelectorAll(".time-slot").forEach(slot => slot.classList.remove("selected"));
        button.classList.add("selected");
        bookingTime.value = time;
        updateSummary();
      });
    }
    timeSlots.appendChild(button);
  });
  updateSummary();
}

function formatDate(dateString) {
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
}

function formatMoney(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function updateSummary() {
  const service = getSelectedService();
  const date = bookingDate.value;
  const time = bookingTime.value;

  if (!service || !date || !time) {
    bookingSummary.innerHTML = "<h3>Resumo</h3><p>Selecione serviço, data e horário.</p>";
    return;
  }

  bookingSummary.innerHTML = `
    <h3>Resumo do agendamento</h3>
    <div class="summary-row"><span>Serviço</span><strong>${service.name}</strong></div>
    <div class="summary-row"><span>Data</span><strong>${formatDate(date)}</strong></div>
    <div class="summary-row"><span>Horário</span><strong>${time}</strong></div>
    <div class="summary-row"><span>Valor</span><strong>${formatMoney(service.price)}</strong></div>
  `;
}

document.querySelectorAll('input[name="bookingService"]').forEach(input => {
  input.addEventListener("change", updateSummary);
});



bookingForm.addEventListener("submit", async event => {
  event.preventDefault();

  const service = getSelectedService();
  const date = bookingDate.value;
  const time = bookingTime.value;

  if (!service || !date || !time) {
    showBookingMessage("Escolha o serviço, a data e o horário.", "error");
    return;
  }

  const submitButton = bookingForm.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;

  const item = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    clientId: session.id,
    clientName: session.name,
    clientPhone: session.phone,
    clientEmail: session.email,
    service: service.name,
    price: service.price,
    duration: service.duration,
    date,
    time,
    notes: document.getElementById("bookingNotes").value.trim(),
    status: "confirmado",
    createdAt: new Date().toISOString()
  };

  try {
    if (!window.RulerSupabase) throw new Error("Banco online indisponível");
    const occupied = await window.RulerSupabase.occupied(date);
    if (occupied.includes(time)) {
      showBookingMessage("Este horário acabou de ser reservado. Escolha outro.", "error");
      await renderTimeSlots();
      return;
    }

    await window.RulerSupabase.createAppointment(item);
    bookingForm.reset();
    bookingDate.value = "";
    bookingTime.value = "";
    calendarView = new Date(today.getFullYear(), today.getMonth(), 1);
    renderCalendar();
    timeSlots.innerHTML = '<p class="slot-hint">Selecione uma data para ver os horários.</p>';
    updateSummary();
    renderMyBookings();
    showBookingMessage("Horário confirmado e enviado para a barbearia!", "success");
  } catch (error) {
    console.error("Erro ao criar agendamento:", error);
    const duplicate = String(error?.message || "").toLowerCase().includes("duplicate") || String(error?.code || "") === "23505";
    showBookingMessage(duplicate ? "Este horário acabou de ser reservado. Escolha outro." : "Não foi possível confirmar o agendamento. Verifique sua internet e tente novamente.", "error");
    await renderTimeSlots();
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});

function showBookingMessage(text, type) {
  bookingMessage.textContent = text;
  bookingMessage.className = `message ${type}`;
  setTimeout(() => {
    bookingMessage.textContent = "";
    bookingMessage.className = "message";
  }, 3500);
}

function renderMyBookings() {
  const items = getAppointments()
    .filter(item => item.clientId === session.id)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  myBookingsList.innerHTML = "";

  if (!items.length) {
    myBookingsList.innerHTML = '<div class="empty-bookings">Você ainda não possui horários marcados.</div>';
    return;
  }

  items.forEach(item => {
    const card = document.createElement("article");
    card.className = `appointment-card ${item.status}`;
    card.innerHTML = `
      <div class="appointment-date">
        <strong>${formatDate(item.date)}</strong>
        <span>${item.time}</span>
      </div>
      <div class="appointment-info">
        <strong>${item.service}</strong>
        <span>${formatMoney(item.price)}</span>
        <small class="status-label">${item.status}</small>
      </div>
      ${item.status !== "cancelado" ? `<a class="cancel-booking" href="https://wa.me/5547996793992?text=${encodeURIComponent(`Olá! Gostaria de cancelar meu horário de ${item.service} em ${formatDate(item.date)} às ${item.time}. Meu nome é ${session.name}.`)}" target="_blank" rel="noopener">Cancelar pelo WhatsApp</a>` : ""}
    `;
    myBookingsList.appendChild(card);
  });
}


document.getElementById("clientLogoutBtn").addEventListener("click", () => {
  localStorage.removeItem(CLIENT_SESSION_KEY);
  sessionStorage.removeItem(CLIENT_SESSION_KEY);
  window.location.href = "cliente-login.html";
});

renderMyBookings();
updateSummary();

