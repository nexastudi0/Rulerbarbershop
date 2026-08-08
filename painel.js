const CLIENTS_KEY = "ruler_clients";
const SESSION_KEY = "ruler_session";

const session = JSON.parse(
  localStorage.getItem(SESSION_KEY) ||
  sessionStorage.getItem(SESSION_KEY) ||
  "null"
);

if (!session) {
  window.location.href = "login.html";
}

const form = document.getElementById("clientForm");
const tbody = document.getElementById("clientTableBody");
const emptyState = document.getElementById("emptyState");
const count = document.getElementById("clientCount");
const search = document.getElementById("clientSearch");
const message = document.getElementById("clientMessage");
const cancelEdit = document.getElementById("cancelEdit");
const formTitle = document.getElementById("clientFormTitle");

document.getElementById("userName").textContent = session?.name || "Administrador";

function getClients() {
  return JSON.parse(localStorage.getItem(CLIENTS_KEY) || "[]");
}

function saveClients(clients) {
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
}

function showMessage(text, type = "success") {
  message.textContent = text;
  message.className = `message ${type}`;
  setTimeout(() => {
    message.textContent = "";
    message.className = "message";
  }, 2500);
}

function formatDate(date) {
  if (!date) return "Não informado";
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function renderClients(filter = "") {
  const clients = getClients();
  const term = filter.trim().toLowerCase();
  const filtered = clients.filter(client =>
    client.name.toLowerCase().includes(term) ||
    client.phone.toLowerCase().includes(term) ||
    (client.email || "").toLowerCase().includes(term)
  );

  count.textContent = clients.length;
  tbody.innerHTML = "";
  emptyState.style.display = filtered.length ? "none" : "block";

  filtered
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach(client => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <div class="client-name">${escapeHtml(client.name)}</div>
          <div class="client-email">${escapeHtml(client.email || "Sem e-mail")}</div>
        </td>
        <td>
          <a href="https://wa.me/55${digits(client.phone)}" target="_blank" rel="noopener">
            ${escapeHtml(client.phone)}
          </a>
        </td>
        <td>${escapeHtml(client.service)}</td>
        <td>${formatDate(client.date)}</td>
        <td>
          <div class="table-actions">
            <button class="action-btn edit" data-action="edit" data-id="${client.id}">Editar</button>
            <button class="action-btn delete" data-action="delete" data-id="${client.id}">Excluir</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
}

function digits(value) {
  return String(value).replace(/\D/g, "");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[char]));
}

function resetForm() {
  form.reset();
  document.getElementById("clientId").value = "";
  cancelEdit.classList.add("hidden");
  formTitle.textContent = "Adicionar cliente";
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const id = document.getElementById("clientId").value;
  const client = {
    id: id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    name: document.getElementById("clientName").value.trim(),
    phone: document.getElementById("clientPhone").value.trim(),
    email: document.getElementById("clientEmail").value.trim(),
    service: document.getElementById("clientService").value,
    date: document.getElementById("clientDate").value,
    notes: document.getElementById("clientNotes").value.trim()
  };

  const clients = getClients();
  const existingIndex = clients.findIndex(item => item.id === client.id);

  if (existingIndex >= 0) {
    clients[existingIndex] = client;
    showMessage("Cliente atualizado com sucesso.");
  } else {
    clients.push(client);
    showMessage("Cliente salvo com sucesso.");
  }

  saveClients(clients);
  resetForm();
  renderClients(search.value);
});

tbody.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const clients = getClients();
  const client = clients.find(item => item.id === button.dataset.id);
  if (!client) return;

  if (button.dataset.action === "edit") {
    document.getElementById("clientId").value = client.id;
    document.getElementById("clientName").value = client.name;
    document.getElementById("clientPhone").value = client.phone;
    document.getElementById("clientEmail").value = client.email || "";
    document.getElementById("clientService").value = client.service;
    document.getElementById("clientDate").value = client.date || "";
    document.getElementById("clientNotes").value = client.notes || "";
    cancelEdit.classList.remove("hidden");
    formTitle.textContent = "Editar cliente";
    document.getElementById("novo").scrollIntoView({ behavior: "smooth" });
  }

  if (button.dataset.action === "delete") {
    if (!confirm(`Excluir o cliente ${client.name}?`)) return;
    saveClients(clients.filter(item => item.id !== client.id));
    renderClients(search.value);
  }
});

cancelEdit.addEventListener("click", resetForm);
search.addEventListener("input", () => renderClients(search.value));

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = "login.html";
});

renderClients();


// Agenda online dos clientes
const APPOINTMENTS_KEY = "ruler_appointments";
const appointmentTableBody = document.getElementById("appointmentTableBody");
const appointmentFilterDate = document.getElementById("appointmentFilterDate");
const appointmentsEmpty = document.getElementById("appointmentsEmpty");

function getAppointments() {
  return JSON.parse(localStorage.getItem(APPOINTMENTS_KEY) || "[]");
}

function saveAppointments(items) {
  localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(items));
}

function formatAppointmentDate(date) {
  if (!date) return "";
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function renderAppointments() {
  const selectedDate = appointmentFilterDate?.value || "";
  const items = getAppointments()
    .filter(item => !selectedDate || item.date === selectedDate)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  appointmentTableBody.innerHTML = "";
  appointmentsEmpty.style.display = items.length ? "none" : "block";

  items.forEach(item => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${formatAppointmentDate(item.date)}</strong><br><span class="client-email">${item.time}</span></td>
      <td><div class="client-name">${escapeHtml(item.clientName)}</div><div class="client-email">${escapeHtml(item.clientEmail || "")}</div></td>
      <td>${escapeHtml(item.service)}<br><span class="client-email">R$ ${Number(item.price).toFixed(2).replace(".", ",")}</span></td>
      <td><a href="https://wa.me/55${digits(item.clientPhone)}" target="_blank">${escapeHtml(item.clientPhone)}</a></td>
      <td><span class="admin-status ${item.status}">${item.status}</span></td>
      <td>
        <div class="table-actions">
          ${item.status !== "cancelado" ? `<button class="action-btn delete" data-appointment-action="cancel" data-id="${item.id}">Cancelar</button>` : ""}
          <button class="action-btn edit" data-appointment-action="delete" data-id="${item.id}">Excluir</button>
        </div>
      </td>
    `;
    appointmentTableBody.appendChild(tr);
  });
}

appointmentFilterDate?.addEventListener("change", renderAppointments);

appointmentTableBody?.addEventListener("click", event => {
  const button = event.target.closest("[data-appointment-action]");
  if (!button) return;

  let items = getAppointments();
  const item = items.find(appointment => appointment.id === button.dataset.id);
  if (!item) return;

  if (button.dataset.appointmentAction === "cancel") {
    if (!confirm("Cancelar este agendamento?")) return;
    item.status = "cancelado";
  } else {
    if (!confirm("Excluir definitivamente este registro?")) return;
    items = items.filter(appointment => appointment.id !== item.id);
  }

  saveAppointments(items);
  renderAppointments();
});

renderAppointments();

const STAFF_KEY="ruler_users";const empSec=document.getElementById("funcionarios"),empNav=document.getElementById("employeesNavLink"),empForm=document.getElementById("employeeForm"),empBody=document.getElementById("employeeTableBody"),empEmpty=document.getElementById("employeesEmpty"),empMsg=document.getElementById("employeeMessage"),empCancel=document.getElementById("cancelEmployeeEdit");function staff(){return JSON.parse(localStorage.getItem(STAFF_KEY)||"[]")}function saveStaff(v){localStorage.setItem(STAFF_KEY,JSON.stringify(v))}function empMessage(t,c="success"){empMsg.textContent=t;empMsg.className=`message ${c}`;setTimeout(()=>{empMsg.textContent="";empMsg.className="message"},2500)}function resetEmp(){empForm?.reset();document.getElementById("employeeId").value="";document.getElementById("employeeActive").checked=true;empCancel?.classList.add("hidden")}function renderEmp(){if(session?.role!=="admin")return;const list=staff();empBody.innerHTML="";empEmpty.style.display=list.length?"none":"block";list.forEach(u=>{const tr=document.createElement("tr"),protectedUser=u.id==="admin-ruler-principal"||u.id===session.id;tr.innerHTML=`<td><div class="client-name">${escapeHtml(u.name)}</div><div class="client-email">${escapeHtml(u.email)}</div></td><td>${u.role==="admin"?"Administrador":"Funcionário"}</td><td><span class="admin-status ${u.active===false?"cancelado":"confirmado"}">${u.active===false?"Desativado":"Ativo"}</span></td><td><div class="table-actions"><button class="action-btn edit" data-emp="edit" data-id="${u.id}">Editar</button>${protectedUser?"":`<button class="action-btn delete" data-emp="delete" data-id="${u.id}">Excluir</button>`}</div></td>`;empBody.appendChild(tr)})}if(session?.role!=="admin"){empSec?.remove();empNav?.remove()}else renderEmp();empForm?.addEventListener("submit",e=>{e.preventDefault();if(session?.role!=="admin")return;const id=document.getElementById("employeeId").value,name=document.getElementById("employeeName").value.trim(),email=document.getElementById("employeeEmail").value.trim().toLowerCase(),password=document.getElementById("employeePassword").value,role=document.getElementById("employeeRole").value,active=document.getElementById("employeeActive").checked,list=staff();if(list.some(u=>u.email.toLowerCase()===email&&u.id!==id))return empMessage("Este e-mail já está cadastrado.","error");if(!id&&!password)return empMessage("Informe uma senha para o novo funcionário.","error");const i=list.findIndex(u=>u.id===id);if(i>=0){list[i]={...list[i],name,email,role,active,password:password||list[i].password};empMessage("Funcionário atualizado.")}else{list.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,email,password,role,active});empMessage("Funcionário cadastrado.")}saveStaff(list);resetEmp();renderEmp()});empBody?.addEventListener("click",e=>{const b=e.target.closest("[data-emp]");if(!b||session?.role!=="admin")return;let list=staff();const u=list.find(x=>x.id===b.dataset.id);if(!u)return;if(b.dataset.emp==="edit"){document.getElementById("employeeId").value=u.id;document.getElementById("employeeName").value=u.name;document.getElementById("employeeEmail").value=u.email;document.getElementById("employeePassword").value="";document.getElementById("employeeRole").value=u.role||"funcionario";document.getElementById("employeeActive").checked=u.active!==false;empCancel.classList.remove("hidden");empSec.scrollIntoView({behavior:"smooth"})}else{if(!confirm(`Excluir o acesso de ${u.name}?`))return;list=list.filter(x=>x.id!==u.id);saveStaff(list);renderEmp()}});empCancel?.addEventListener("click",resetEmp);