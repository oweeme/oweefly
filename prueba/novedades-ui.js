const $ = (id) => document.getElementById(id);

function pintar({ novedad, avisarNovedades = true }) {
  $("novedad").hidden = !(avisarNovedades && novedad);
  if (novedad) {
    $("novedad-texto").textContent = `Hay una versión nueva de oweefly: ${novedad.version}.`;
    $("novedad-enlace").href = novedad.url;
  }
  $("novedad-opcion").checked = avisarNovedades;
}
chrome.storage.local.get(["novedad", "avisarNovedades"]).then(pintar);
chrome.storage.onChanged.addListener(() => chrome.storage.local.get(["novedad", "avisarNovedades"]).then(pintar));
$("novedad-opcion").onchange = () => chrome.storage.local.set({ avisarNovedades: $("novedad-opcion").checked });
