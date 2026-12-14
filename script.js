// ⚠️ CONFIRME as duas URLs (produção = "/webhook/", não "/webhook-test/")
const WEBHOOK_URL = "https://n8n.vmax.ia.br/webhook/recebe-render";
const VALIDA_URL  = "https://n8n.vmax.ia.br/webhook/valida-contato";

const $ = (id) => document.getElementById(id);
const contactId = new URLSearchParams(location.search).get("contactId");

function hojeBrasilia(offsetDias = 0) {
  const base = new Date(Date.now() + offsetDias * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(base);
}

// Padrão: últimos 7 dias (horário de Brasília)
$("dataInicial").value = hojeBrasilia(-7);
$("horaInicial").value = "00:00";
$("dataFinal").value = hojeBrasilia(0);
$("horaFinal").value = "23:59";

function mostrarErro(texto) {
  const m = $("msg");
  m.textContent = texto;
  m.style.display = texto ? "block" : "none";
}

function consultar() {
  mostrarErro("");
  if (!contactId) { $("empty").style.display = "flex"; return; }

  const inicio = new Date(`${$("dataInicial").value}T${$("horaInicial").value}:00.000-03:00`);
  const fim = new Date(`${$("dataFinal").value}T${$("horaFinal").value}:59.999-03:00`);

  if (isNaN(inicio) || isNaN(fim)) { mostrarErro("Preencha todas as datas e horários."); return; }
  if (inicio > fim) { mostrarErro("A data/hora inicial não pode ser posterior à final."); return; }

  $("f_contactId").value = contactId;
  $("f_dataInicial").value = inicio.toISOString();
  $("f_dataFinal").value = fim.toISOString();
  $("f_limite").value = $("limite").value;
  $("f_busca").value = $("busca").value.trim();

  const envio = $("envio");
  envio.action = WEBHOOK_URL;
  $("loading").classList.add("on");
  $("aplicarBtn").disabled = true;
  envio.submit();
}

$("resultado").addEventListener("load", () => {
  $("loading").classList.remove("on");
  $("aplicarBtn").disabled = false;
});

$("filtros").addEventListener("submit", (e) => { e.preventDefault(); consultar(); });

$("maisBtn").addEventListener("click", () => {
  const sel = $("limite");
  const novo = Math.min(Number(sel.value) + 15, 100);
  if (![...sel.options].some(o => Number(o.value) === novo)) {
    sel.add(new Option(`${novo} últimas`, novo));
  }
  sel.value = novo;
  consultar();
});

async function validarContato() {
  if (!contactId) { $("empty").style.display = "flex"; return false; }
  try {
    const r = await fetch(`${VALIDA_URL}?contactId=${encodeURIComponent(contactId)}`);
    const d = await r.json();
    if (!d.valido) {
      mostrarErro("Contato não encontrado.");
      $("aplicarBtn").disabled = true;
      $("maisBtn").disabled = true;
      return false;
    }
    $("contatoNome").textContent = d.nome || "";
    $("contatoTel").textContent = d.telefone || "";
    $("avatar").textContent = (d.nome || "?").trim().charAt(0).toUpperCase();
    $("contatoBox").classList.add("on");
    return true;
  } catch (e) {
    mostrarErro("Não foi possível validar o contato. Tente novamente.");
    return false;
  }
}

validarContato().then(ok => { if (ok) consultar(); });
