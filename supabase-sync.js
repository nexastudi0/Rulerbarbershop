(function () {
  const config = window.RULER_SUPABASE_CONFIG || {};
  const STORAGE_KEY = "ruler_appointments";

  if (!window.supabase || !config.url || !config.publishableKey) {
    console.error("Supabase não configurado.");
    return;
  }

  const client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  function cacheGet() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
    catch (_) { return []; }
  }

  function cacheSet(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.isArray(items) ? items : []));
  }

  function parseMeta(value) {
    if (!value) return {};
    try { return JSON.parse(value); }
    catch (_) { return { notes: String(value) }; }
  }

  function normalizeTime(value) {
    return String(value || "").slice(0, 5);
  }

  function fromRow(row) {
    const meta = parseMeta(row.observacao);
    return {
      id: String(row.id),
      clientId: meta.clientId || "",
      clientName: row.nome || "",
      clientPhone: row.telefone || "",
      clientEmail: meta.email || "",
      service: row.servico || "",
      barber: row.barbeiro || "",
      price: Number(meta.price || 0),
      duration: Number(meta.duration || 0),
      date: row.data || "",
      time: normalizeTime(row.horario),
      notes: meta.notes || "",
      status: row.status === "agendado" ? "confirmado" : (row.status || "confirmado"),
      createdAt: row.criado_em || ""
    };
  }

  function toRow(item) {
    return {
      nome: item.clientName,
      telefone: item.clientPhone,
      servico: item.service,
      barbeiro: item.barber || null,
      data: item.date,
      horario: item.time,
      observacao: JSON.stringify({
        clientId: item.clientId || "",
        email: item.clientEmail || "",
        price: Number(item.price || 0),
        duration: Number(item.duration || 0),
        notes: item.notes || ""
      }),
      status: item.status || "confirmado"
    };
  }

  async function occupied(date) {
    const { data, error } = await client.rpc("horarios_ocupados", { data_consulta: date });
    if (error) throw error;
    return (data || []).map(item => normalizeTime(item.horario));
  }

  async function createAppointment(item) {
    const { error } = await client.from("agendamentos").insert(toRow(item));
    if (error) throw error;
    const local = cacheGet();
    local.push(item);
    cacheSet(local);
    return item;
  }

  async function getAdminAppointments() {
    const { data, error } = await client
      .from("agendamentos")
      .select("*")
      .order("data", { ascending: true })
      .order("horario", { ascending: true });
    if (error) throw error;
    const items = (data || []).map(fromRow);
    cacheSet(items);
    return items;
  }

  async function updateAppointment(id, changes) {
    const payload = {};
    if (Object.prototype.hasOwnProperty.call(changes, "status")) payload.status = changes.status;
    if (Object.prototype.hasOwnProperty.call(changes, "date")) payload.data = changes.date;
    if (Object.prototype.hasOwnProperty.call(changes, "time")) payload.horario = changes.time;
    const { error } = await client.from("agendamentos").update(payload).eq("id", Number(id));
    if (error) throw error;
  }

  async function deleteAppointment(id) {
    const { error } = await client.from("agendamentos").delete().eq("id", Number(id));
    if (error) throw error;
  }

  window.RulerSupabase = {
    client,
    cacheGet,
    cacheSet,
    occupied,
    createAppointment,
    getAdminAppointments,
    updateAppointment,
    deleteAppointment
  };
})();
