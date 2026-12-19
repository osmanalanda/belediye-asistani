/**
 * Belediye Asistanı – UI. Hash-routed views rendered into #view.
 * All user text goes through esc() before touching innerHTML.
 */
(function () {
  "use strict";
  const { Store, classify, quakePriority, draftPetition, REHBER } = BA;
  const view = document.getElementById("view");

  const ROUTES = [
    ["bildirim", "Bildirim yap"], ["takip", "Takip"], ["rehber", "Başvuru rehberi"],
    ["deprem", "🚨 Deprem modu"], ["pano", "Personel panosu"],
  ];

  /** Escape text for safe HTML insertion. */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (iso) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
  const mahalleOptions = (empty) => `<option value="">${empty}</option>` + Store.MAHALLELER.map((m) => `<option>${m}</option>`).join("");

  // ---------- Citizen: new report ----------
  function viewBildirim() {
    view.innerHTML = `
      <h2>Sorununuzu yazın, gerisini biz yönlendirelim</h2>
      <p class="lead">Kendi cümlelerinizle anlatın. Sistem doğru birimi, aciliyeti ve dilekçeyi sizin için hazırlar.</p>
      <div class="card">
        <form id="f">
          <label for="txt">Sorun nedir?</label>
          <textarea id="txt" required placeholder="Örn: Fatih Mahallesi'nde okul önünde derin bir çukur var, çocuklar için tehlikeli."></textarea>
          <div class="grid2">
            <div><label for="mh">Mahalle</label><select id="mh">${mahalleOptions("Seçiniz")}</select></div>
            <div><label for="ad">Ad Soyad (isteğe bağlı)</label><input type="text" id="ad" autocomplete="name"></div>
          </div>
          <p><button type="submit">Analiz et ve gönder</button></p>
        </form>
      </div>
      <div id="out"></div>`;
    document.getElementById("f").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = document.getElementById("txt").value.trim();
      if (!text) return;
      const r = classify(text);
      const mahalle = document.getElementById("mh").value;
      const ad = document.getElementById("ad").value.trim();
      const t = Store.add({ text, mahalle, ad, tip: "sikayet", catId: r.cat.id, kategori: r.cat.ad, birim: r.cat.birim, aciliyet: r.aciliyet });
      const dilekce = draftPetition({ birim: r.cat.birim, kategori: r.cat.ad, mahalle, text, ad });
      const emergency = r.aciliyet === "Acil" ? `<div class="emergency">⚠️ Bu bildirim acil görünüyor. Can güvenliği varsa hemen 112'yi arayın.</div>` : "";
      document.getElementById("out").innerHTML = `
        <div class="card result">
          ${emergency}
          <h3 style="margin:0">✅ Bildiriminiz alındı</h3>
          <dl>
            <dt>Takip numarası</dt><dd>${esc(t.id)}</dd>
            <dt>Kategori</dt><dd>${esc(r.cat.ad)}</dd>
            <dt>Yönlendirilen birim</dt><dd>${esc(r.cat.birim)}</dd>
            <dt>Aciliyet</dt><dd><span class="pill ${r.aciliyet}">${r.aciliyet}</span></dd>
            <dt>Tahmini süre</dt><dd>${esc(r.cat.sla || "10 iş günü")}</dd>
            <dt>Eşleşme güveni</dt><dd>%${Math.round(r.guven * 100)}${r.eslesen.length ? " · " + esc(r.eslesen.join(", ")) : ""}</dd>
          </dl>
          <b>Hazırlanan dilekçe taslağı</b>
          <pre class="petition" id="pet">${esc(dilekce)}</pre>
          <button class="ghost" id="cp" type="button">Dilekçeyi kopyala</button>
        </div>`;
      document.getElementById("cp").addEventListener("click", (ev) => {
        const btn = ev.target;
        const done = () => { btn.textContent = "Kopyalandı ✓"; };
        (navigator.clipboard ? navigator.clipboard.writeText(dilekce).then(done, done) : Promise.resolve().then(done));
      });
      document.getElementById("out").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // ---------- Citizen: tracking ----------
  function viewTakip(prefill) {
    view.innerHTML = `
      <h2>Bildirim takibi</h2>
      <p class="lead">Takip numaranızı girin (örn. BA-1001).</p>
      <div class="card">
        <form id="f"><div style="display:flex;gap:10px;flex-wrap:wrap">
          <input type="text" id="no" style="flex:1;min-width:200px" placeholder="BA-1001" value="${esc(prefill || "")}" aria-label="Takip numarası">
          <button type="submit">Sorgula</button></div></form>
      </div><div id="out"></div>`;
    const show = (id) => {
      const t = Store.find(id);
      document.getElementById("out").innerHTML = t
        ? `<div class="card result"><h3 style="margin:0">${esc(t.id)} · <span class="pill ${t.durum === "Çözüldü" ? "Normal" : "Yüksek"}">${esc(t.durum)}</span></h3>
           <dl><dt>Birim</dt><dd>${esc(t.birim)}</dd><dt>Kategori</dt><dd>${esc(t.kategori)}</dd><dt>Oluşturulma</dt><dd>${fmt(t.createdAt)}</dd></dl>
           <p>${esc(t.text)}</p>
           <ul class="timeline">${t.gecmis.map((g) => `<li><b>${esc(g.durum)}</b> · ${fmt(g.t)}</li>`).join("")}</ul></div>`
        : `<div class="card result"><span class="empty">Bu numarayla kayıt bulunamadı.</span></div>`;
    };
    document.getElementById("f").addEventListener("submit", (e) => { e.preventDefault(); show(document.getElementById("no").value); });
    if (prefill) show(prefill);
  }

  // ---------- Citizen: application guide ----------
  function viewRehber() {
    view.innerHTML = `
      <h2>Başvuru rehberi</h2>
      <p class="lead">Sık yapılan işlemler için örnek belge listeleri. Güncel şartları ilgili belediyeden doğrulayın.</p>
      <div class="card">${REHBER.map((r) => `
        <details class="guide-item"><summary>${esc(r.ad)}</summary>
          <ul>${r.belgeler.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></details>`).join("")}</div>`;
  }

  // ---------- Earthquake mode ----------
  function viewDeprem() {
    view.innerHTML = `
      <h2>🚨 Deprem modu: hasar bildirimi</h2>
      <div class="emergency">Enkaz altında kişi, yaralı ya da gaz kaçağı varsa önce <b>112</b>'yi arayın. Bu form hasar tespit ekibini önceliklendirmek içindir.</div>
      <div class="card"><form id="f">
        <div class="grid2">
          <div class="radios"><b>Binanın durumu</b>
            <label><input type="radio" name="durum" value="enkaz" required> Çökmüş / enkaz altında kişi var</label>
            <label><input type="radio" name="durum" value="agir"> Ağır hasar (eğilme, kolon çatlağı)</label>
            <label><input type="radio" name="durum" value="orta"> Orta hasar (duvar çatlakları)</label>
            <label><input type="radio" name="durum" value="hafif"> Hafif hasar (sıva çatlağı)</label></div>
          <div class="checks"><b>Ek riskler</b>
            <label><input type="checkbox" id="gaz"> Gaz kokusu var</label>
            <label><input type="checkbox" id="yarali"> Yaralı var</label>
            <label><input type="checkbox" id="elektrik"> Kopuk elektrik teli</label>
            <label><input type="checkbox" id="su"> Su borusu patlak</label>
            <label><input type="checkbox" id="hassas"> Çocuk / yaşlı / engelli içeride</label></div>
        </div>
        <div class="grid2">
          <div><label for="kisi">Binada yaşayan kişi sayısı</label><input type="number" id="kisi" min="0" max="500" value="4"></div>
          <div><label for="mh">Mahalle</label><select id="mh" required>${mahalleOptions("Seçiniz")}</select></div>
        </div>
        <label for="adres">Adres / tarif</label><input type="text" id="adres" required placeholder="Sokak, bina no, yakındaki belirgin yer">
        <p><button type="submit" class="danger">Bildirimi gönder</button></p>
      </form></div><div id="out"></div>`;
    document.getElementById("f").addEventListener("submit", (e) => {
      e.preventDefault();
      const g = (id) => document.getElementById(id);
      const f = { durum: document.querySelector("input[name=durum]:checked").value, gaz: g("gaz").checked, yarali: g("yarali").checked,
        elektrik: g("elektrik").checked, su: g("su").checked, hassas: g("hassas").checked, kisi: g("kisi").value };
      const p = quakePriority(f);
      const text = `Deprem hasarı (${f.durum}) – ${g("adres").value.trim()}. Kişi: ${f.kisi}.` +
        [f.gaz && " Gaz kokusu.", f.yarali && " Yaralı var.", f.elektrik && " Elektrik teli.", f.su && " Su borusu.", f.hassas && " Hassas kişi var."].filter(Boolean).join("");
      const t = Store.add({ text, mahalle: g("mh").value, ad: "", tip: "afet", catId: "afet", kategori: "Deprem hasar bildirimi",
        birim: "Afet Koordinasyon (AKOM)", aciliyet: p.renk === "Kırmızı" ? "Acil" : p.renk === "Turuncu" ? "Yüksek" : "Normal", skor: p.score, renk: p.renk });
      g("out").innerHTML = `<div class="card result" style="border-left-color:var(--${{ Kırmızı: "red", Turuncu: "orange", Sarı: "yellow", Yeşil: "green" }[p.renk]})">
        <h3 style="margin:0">Öncelik: <span class="pill ${p.renk}">${p.renk}</span> · skor ${p.score}</h3>
        <p><b>${esc(p.mesaj)}</b></p>
        <dl><dt>Takip numarası</dt><dd>${esc(t.id)}</dd><dt>Birim</dt><dd>Afet Koordinasyon (AKOM)</dd></dl></div>`;
    });
  }

  // ---------- Staff board ----------
  let filterBirim = "";
  const RANK = { Acil: 0, Yüksek: 1, Normal: 2 };

  /** Count open tickets in the same neighbourhood and category (possible duplicates). */
  function clusterSize(t, list) {
    return list.filter((x) => x.durum !== "Çözüldü" && x.mahalle && x.mahalle === t.mahalle && x.catId === t.catId).length;
  }

  function viewPano() {
    const all = Store.all();
    const list = all.filter((t) => !filterBirim || t.birim === filterBirim);
    const birimler = [...new Set(all.map((t) => t.birim))].sort();
    const open = all.filter((t) => t.durum !== "Çözüldü");
    const stats = [["Toplam", all.length], ["Açık", open.length], ["Acil / yüksek açık", open.filter((t) => t.aciliyet !== "Normal").length],
      ["Çözüm oranı", all.length ? Math.round(((all.length - open.length) / all.length) * 100) + "%" : "–"]];
    const sorted = (d) => list.filter((t) => t.durum === d).sort((a, b) =>
      (b.skor || 0) - (a.skor || 0) || RANK[a.aciliyet] - RANK[b.aciliyet] || new Date(b.createdAt) - new Date(a.createdAt));
    const card = (t) => {
      const c = t.durum !== "Çözüldü" ? clusterSize(t, all) : 1;
      const next = Store.DURUMLAR.filter((d) => d !== t.durum);
      return `<div class="ticket ${t.aciliyet}">
        <div class="meta"><b>${esc(t.id)}</b><span class="pill ${esc(t.renk || t.aciliyet)}">${esc(t.renk || t.aciliyet)}</span><span class="tag">${esc(t.birim)}</span></div>
        <p>${esc(t.text)}</p>
        <div class="meta"><span>${esc(t.mahalle || "Mahalle yok")} · ${fmt(t.createdAt)}</span></div>
        ${c > 1 ? `<div class="cluster">⚠ Aynı mahallede ${c} benzer açık bildirim: tek ekiple birleştirin</div>` : ""}
        <div class="actions">${next.map((d) => `<button class="ghost small" data-id="${esc(t.id)}" data-d="${esc(d)}">${esc(d)} yap</button>`).join("")}</div></div>`;
    };
    view.innerHTML = `
      <h2>Personel panosu</h2>
      <p class="lead">Acil ve afet bildirimleri üstte. Benzer bildirimler otomatik gruplanır. (Demo: giriş gerekmez.)</p>
      <div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join("")}</div>
      <div class="filters"><label for="fb" style="margin:0">Birim:</label>
        <select id="fb"><option value="">Tümü</option>${birimler.map((b) => `<option ${b === filterBirim ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>
        <button class="ghost small" id="rs" type="button">Demo verisini sıfırla</button></div>
      <div class="board">${Store.DURUMLAR.map((d) => {
        const items = sorted(d);
        return `<section class="col" aria-label="${d}"><h3>${d}<span>${items.length}</span></h3>${items.map(card).join("") || '<span class="empty">Kayıt yok</span>'}</section>`;
      }).join("")}</div>`;
    document.getElementById("fb").addEventListener("change", (e) => { filterBirim = e.target.value; viewPano(); });
    document.getElementById("rs").addEventListener("click", () => { Store.reset(); viewPano(); });
    view.querySelectorAll("button[data-id]").forEach((b) => b.addEventListener("click", () => { Store.setStatus(b.dataset.id, b.dataset.d); viewPano(); }));
  }

  // ---------- Router ----------
  function render() {
    const [name, arg] = (location.hash.slice(1) || "bildirim").split("/");
    const route = ROUTES.some(([r]) => r === name) ? name : "bildirim";
    document.getElementById("tabs").innerHTML = ROUTES.map(([r, label]) =>
      `<a href="#${r}" ${r === route ? 'aria-current="page"' : ""}>${label}</a>`).join("");
    ({ bildirim: viewBildirim, takip: () => viewTakip(arg), rehber: viewRehber, deprem: viewDeprem, pano: viewPano })[route]();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  render();
})();
