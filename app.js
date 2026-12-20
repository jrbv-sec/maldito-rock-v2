
const WHATSAPP = "56982475493";
const PAGE_SIZE = 40;
let catalog = [], covers = {}, filtered = [], visible = PAGE_SIZE;
const state = { query:"", format:"", genre:"", onlyNew:false, sort:"artist" };
const $ = id => document.getElementById(id);
const norm = value => (value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const wa = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const fmtGroup = f => ["CD","Vinilo"].includes(f) ? f : "Otros";

async function loadData(){
  const [c, cv] = await Promise.all([
    fetch("data/catalog.json").then(r => { if(!r.ok) throw new Error("No se pudo cargar el catálogo"); return r.json(); }),
    fetch("data/covers.json").then(r => r.ok ? r.json() : {covers:{}})
  ]);
  catalog = c;
  covers = cv.covers || {};
  $("year").textContent = new Date().getFullYear();
  buildGenres();
  renderFeatured();
  applyFilters();
}
function buildGenres(){
  const genres = [...new Set(catalog.map(x=>x.genre).filter(Boolean))].sort((a,b)=>a==="Sin género"?1:b==="Sin género"?-1:a.localeCompare(b,"es"));
  $("genre-filter").innerHTML = '<option value="">Todos los géneros</option>' + genres.map(g=>`<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("");
}
function initials(item){
  const words = (item.artist || item.album || "MR").replace(/[^\p{L}\p{N}\s]/gu,"").split(/\s+/).filter(w=>w && !["THE","LOS","LAS","DE","LA","EL"].includes(w.toUpperCase()));
  return ((words[0]||"M")[0] + (words[1]||"R")[0]).toUpperCase();
}
function palette(item){
  const palettes = [["#6e1420","#16090d"],["#24543e","#081b13"],["#77531d","#201507"],["#41414d","#101015"],["#68223c","#1b0912"],["#24476b","#091521"]];
  let hash=0; for(const ch of (item.artist+item.album)) hash=(hash*31+ch.charCodeAt(0))>>>0;
  return palettes[hash%palettes.length];
}
function coverMarkup(item){
  const cover = covers[item.barcode];
  const imageUrl = cover && cover.url;
  const [p1,p2] = palette(item);
  const image = imageUrl
    ? `<img class="cover-image" loading="lazy" decoding="async" src="${escapeHtml(imageUrl)}" alt="Portada de ${escapeHtml(item.artist)} — ${escapeHtml(item.album)}" onerror="this.remove();this.parentElement.classList.add('image-failed')">`
    : `<div class="cover-placeholder" style="--p1:${p1};--p2:${p2}"><strong>${escapeHtml(initials(item))}</strong><small>${escapeHtml(item.artist || item.album)}</small></div>`;
  return `<div class="cover-wrap">${image}<span class="format-tag">${escapeHtml(item.format)}</span>${item.new?'<span class="new-tag">Novedad</span>':''}</div>${!imageUrl?'<span class="cover-missing">Portada pendiente de verificación</span>':''}`;
}
function productCard(item, featured=false){
  const name = `${item.artist ? item.artist+" — " : ""}${item.album}`;
  const msg = `Hola Maldito Rock, quiero consultar por: ${name} (${item.format}). Código de barras: ${item.barcode}. ¿Está disponible y cuál es su precio?`;
  return `<article class="product-card">${coverMarkup(item)}<div class="product-meta"><div class="product-artist">${escapeHtml(item.artist || item.album)}</div>${item.artist?`<div class="product-album">${escapeHtml(item.album)}</div>`:""}<div class="product-actions"><a class="ask-link" href="${wa(msg)}" target="_blank" rel="noopener">CONSULTAR POR WHATSAPP ↗</a></div></div></article>`;
}
function renderFeatured(){
  const items = catalog.filter(x=>x.new).slice(0,4);
  $("featured-grid").innerHTML = items.map(x=>productCard(x,true)).join("") || '<p>No hay novedades para mostrar.</p>';
  $("show-new").addEventListener("click",()=>{ $("only-new").checked=true; state.onlyNew=true; applyFilters(); $("catalogo").scrollIntoView(); });
}
function applyFilters(){
  const q = norm(state.query).trim().split(/\s+/).filter(Boolean);
  filtered = catalog.filter(item=>{
    const haystack = norm([item.barcode,item.artist,item.album,item.genre,item.format].join(" "));
    return q.every(word=>haystack.includes(word))
      && (!state.format || fmtGroup(item.format)===state.format)
      && (!state.genre || item.genre===state.genre)
      && (!state.onlyNew || item.new);
  });
  if(state.sort==="album") filtered.sort((a,b)=>a.album.localeCompare(b.album,"es"));
  else if(state.sort==="new") filtered.sort((a,b)=>Number(b.new)-Number(a.new) || a.artist.localeCompare(b.artist,"es"));
  else filtered.sort((a,b)=>(a.artist||a.album).localeCompare(b.artist||b.album,"es"));
  visible=PAGE_SIZE;
  renderCatalog();
}
function renderCatalog(){
  $("catalog-count").textContent = `${filtered.length.toLocaleString("es-CL")} discos`;
  $("result-summary").textContent = `Mostrando ${Math.min(visible,filtered.length).toLocaleString("es-CL")} de ${filtered.length.toLocaleString("es-CL")} resultados`;
  $("product-grid").innerHTML = filtered.slice(0,visible).map(x=>productCard(x)).join("") || '<div class="catalog-empty">No encontramos resultados. Prueba con otro artista, álbum o código de barras.</div>';
  $("load-more").hidden = visible>=filtered.length;
  $("clear-filters").hidden = !(state.query||state.format||state.genre||state.onlyNew);
  document.querySelectorAll("[data-format]").forEach(btn=>btn.classList.toggle("active",btn.dataset.format===state.format));
}
$("search").addEventListener("input",e=>{state.query=e.target.value;applyFilters();});
$("genre-filter").addEventListener("change",e=>{state.genre=e.target.value;applyFilters();});
$("sort").addEventListener("change",e=>{state.sort=e.target.value;applyFilters();});
$("only-new").addEventListener("change",e=>{state.onlyNew=e.target.checked;applyFilters();});
document.querySelectorAll("[data-format]").forEach(btn=>btn.addEventListener("click",()=>{state.format=btn.dataset.format;applyFilters();}));
$("clear-filters").addEventListener("click",()=>{state.query="";state.format="";state.genre="";state.onlyNew=false;$("search").value="";$("genre-filter").value="";$("only-new").checked=false;applyFilters();});
$("load-more").addEventListener("click",()=>{visible+=PAGE_SIZE;renderCatalog();});
loadData().catch(err=>{$("catalog-count").textContent="Error al cargar";$("product-grid").innerHTML=`<div class="catalog-empty">${escapeHtml(err.message)}. Abre el sitio mediante un servidor web (GitHub Pages o Live Server).</div>`;});
