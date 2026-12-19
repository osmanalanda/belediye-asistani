/**
 * Belediye Asistanı – ticket storage.
 * Uses localStorage and falls back to memory when storage is blocked.
 */
(function (global) {
  "use strict";
  const KEY = "ba-tickets-v1";
  const MAHALLELER = ["Cumhuriyet", "Yeni", "Fatih", "Bahçelievler", "Gazi", "Atatürk"];
  const DURUMLAR = ["Yeni", "İnceleniyor", "Çözüldü"];
  let memory = null;

  function read() {
    try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); }
    catch { /* storage blocked or corrupt: use memory */ }
    return memory;
  }
  function write(list) {
    memory = list;
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* memory only */ }
  }

  const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();

  /** Demo tickets so the staff board is not empty on first visit. */
  function seed() {
    const mk = (n, text, mahalle, h, durum) => {
      const r = BA.classify(text);
      return { id: "BA-" + (1000 + n), createdAt: ago(h), text, mahalle, catId: r.cat.id, kategori: r.cat.ad,
        birim: r.cat.birim, aciliyet: r.aciliyet, tip: "sikayet", durum, ad: "", gecmis: [{ t: ago(h), durum: "Yeni" }] };
    };
    return [
      mk(1, "Fatih Mahallesi'nde okul önündeki yolda derin bir çukur var, çocuklar için tehlikeli.", "Fatih", 30, "Yeni"),
      mk(2, "Aynı sokakta asfalt çökmüş, araçlar zorlanıyor, çukur büyüyor.", "Fatih", 26, "Yeni"),
      mk(3, "Çukur yüzünden dün gece bir motosiklet kaza yaptı, yol hâlâ bozuk.", "Fatih", 8, "Yeni"),
      mk(4, "Konteynerler üç gündür boşaltılmıyor, çöp taşıyor ve kötü koku var.", "Yeni", 50, "İnceleniyor"),
      mk(5, "Sokak lambası yanmıyor, karanlık ve yaşlılar için tehlikeli.", "Cumhuriyet", 20, "Yeni"),
      mk(6, "Su borusu patlamış, sokak su altında kaldı, su baskını başlıyor.", "Gazi", 3, "Yeni"),
      mk(7, "Gece geç saatte bir kafeden yüksek gürültü geliyor, rahatsız oluyoruz.", "Bahçelievler", 40, "İnceleniyor"),
      mk(8, "Parktaki kırık bank ve sallanan dal çocuklar için sorun.", "Atatürk", 70, "Çözüldü"),
      mk(9, "Otobüs durağında sefer bilgisi yok, sefer saatleri belirsiz.", "Cumhuriyet", 90, "Çözüldü"),
    ];
  }

  const Store = {
    MAHALLELER, DURUMLAR,
    all() {
      let list = read();
      if (!list) { list = seed(); write(list); }
      return list;
    },
    add(ticket) {
      const list = Store.all();
      ticket.id = "BA-" + (1000 + list.length + 1);
      ticket.createdAt = new Date().toISOString();
      ticket.durum = "Yeni";
      ticket.gecmis = [{ t: ticket.createdAt, durum: "Yeni" }];
      list.unshift(ticket);
      write(list);
      return ticket;
    },
    find(id) { return Store.all().find((t) => t.id === String(id).trim().toUpperCase()); },
    setStatus(id, durum) {
      const list = Store.all();
      const t = list.find((x) => x.id === id);
      if (t && t.durum !== durum) { t.durum = durum; t.gecmis.push({ t: new Date().toISOString(), durum }); write(list); }
    },
    reset() { write(seed()); },
  };
  global.BA = global.BA || {};
  global.BA.Store = Store;
})(window);
