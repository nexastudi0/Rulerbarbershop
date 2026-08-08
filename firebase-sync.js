(function () {
  const STORAGE_KEY = "ruler_appointments";
  const config = window.RULER_FIREBASE_CONFIG || {};
  const databaseURL = String(config.databaseURL || "").replace(/\/$/, "");
  const configured = /^https:\/\/.+/.test(databaseURL);
  const endpoint = configured ? `${databaseURL}/ruler_appointments.json` : "";
  let syncing = false;
  let timer = null;

  function localGet() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
    catch (_) { return []; }
  }

  function localSet(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.isArray(items) ? items : []));
  }

  async function remoteGet() {
    if (!configured) return localGet();
    const response = await fetch(`${endpoint}?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Firebase GET ${response.status}`);
    const data = await response.json();
    if (Array.isArray(data)) return data.filter(Boolean);
    if (data && typeof data === "object") return Object.values(data).filter(Boolean);
    return [];
  }

  async function remotePut(items) {
    if (!configured) return;
    const response = await fetch(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Array.isArray(items) ? items : [])
    });
    if (!response.ok) throw new Error(`Firebase PUT ${response.status}`);
  }

  async function pull(onUpdate) {
    if (!configured || syncing) return localGet();
    syncing = true;
    try {
      const remote = await remoteGet();
      const before = JSON.stringify(localGet());
      const after = JSON.stringify(remote);
      if (before !== after) {
        localSet(remote);
        if (typeof onUpdate === "function") onUpdate(remote);
      }
      window.dispatchEvent(new CustomEvent("ruler-appointments-synced", { detail: remote }));
      return remote;
    } catch (error) {
      console.warn("Não foi possível sincronizar os agendamentos:", error);
      return localGet();
    } finally {
      syncing = false;
    }
  }

  function save(items) {
    localSet(items);
    if (configured) {
      remotePut(items)
        .then(() => window.dispatchEvent(new CustomEvent("ruler-appointments-saved", { detail: items })))
        .catch(error => {
          console.error("Erro ao enviar agendamentos para o banco online:", error);
          window.dispatchEvent(new CustomEvent("ruler-appointments-sync-error"));
        });
    }
  }

  function start(onUpdate, intervalMs) {
    pull(onUpdate);
    if (timer) clearInterval(timer);
    timer = setInterval(() => pull(onUpdate), intervalMs || 5000);
    return () => { if (timer) clearInterval(timer); timer = null; };
  }

  window.RulerAppointments = {
    configured,
    get: localGet,
    save,
    pull,
    start
  };
})();
