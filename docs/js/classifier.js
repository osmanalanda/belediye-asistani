/**
 * Belediye Asistanı – rule-based request classifier (Turkish).
 * Exposes a global `BA` namespace (no build step, works from file://).
 */
(function (global) {
  "use strict";

  /** Lowercase with Turkish rules and strip diacritics so "Çukur" matches "cukur". */
  function norm(s) {
    return String(s)
      .toLocaleLowerCase("tr")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/ı/g, "i");
  }

  /** Categories: keywords are stems written without diacritics (suffix tolerant). */
  const CATEGORIES = [
    { id: "yol", ad: "Yol / kaldırım hasarı", birim: "Fen İşleri", sla: "5 iş günü",
      kw: ["cukur", "asfalt", "kaldirim", "yol bozuk", "yol coktu", "cokme", "rogar kapagi", "tretuvar", "yol cizgi"] },
    { id: "cop", ad: "Çöp / temizlik", birim: "Temizlik İşleri", sla: "2 iş günü",
      kw: ["cop", "atik", "konteyner", "pislik", "kirli", "moloz", "temizlik", "kotu koku"] },
    { id: "gaz", ad: "Gaz kaçağı / yangın", birim: "İtfaiye ve Acil Durum", sla: "Hemen (112'yi de arayın)",
      kw: ["gaz kokusu", "gaz kacagi", "dogalgaz", "yangin", "duman", "patlama"] },
    { id: "su", ad: "Su / kanalizasyon", birim: "Su ve Kanalizasyon", sla: "1 iş günü",
      kw: ["su kesil", "su yok", "su borusu", "kanalizasyon", "tasma", "rogar", "su patla", "sizinti", "lağım", "lagim", "su baskin"] },
    { id: "aydinlatma", ad: "Sokak aydınlatma", birim: "Elektrik / Aydınlatma", sla: "3 iş günü",
      kw: ["sokak lamba", "aydinlatma", "lamba yanmiyor", "karanlik", "direk", "elektrik tel"] },
    { id: "park", ad: "Park / yeşil alan", birim: "Park ve Bahçeler", sla: "7 iş günü",
      kw: ["park", "agac", "ağac", "cimen", "yesil alan", "oyun grubu", "bank", "budama", "dal kirik"] },
    { id: "zabita", ad: "Gürültü / işgal / denetim", birim: "Zabıta", sla: "1 iş günü",
      kw: ["gurultu", "ses ", "isgal", "seyyar", "tezgah", "ruhsatsiz", "kacak", "hakaret", "kavga", "rahatsiz"] },
    { id: "hayvan", ad: "Sokak hayvanları", birim: "Veteriner İşleri", sla: "2 iş günü",
      kw: ["kopek", "kedi", "sokak hayvan", "yarali hayvan", "saldir", "hayvan"] },
    { id: "ulasim", ad: "Toplu taşıma / trafik", birim: "Ulaşım Daire Başkanlığı", sla: "5 iş günü",
      kw: ["otobus", "durak", "dolmus", "trafik", "isik", "yaya gecidi", "otopark", "sefer"] },
    { id: "imar", ad: "İmar / yapı", birim: "İmar ve Şehircilik", sla: "10 iş günü",
      kw: ["ruhsat", "iskan", "kacak yapi", "insaat", "imar", "tadilat", "cephe", "yikim"] },
  ];

  const GENEL = { id: "genel", ad: "Genel başvuru", birim: "Yazı İşleri", sla: "10 iş günü" };

  /** Phrases that mean immediate danger → "Acil". */
  const ACIL = ["gaz kokusu", "gaz kacagi", "yangin", "yaralı", "yarali", "enkaz", "cokmek uzere", "coktu",
    "elektrik tel", "akım", "akim", "su baskin", "bayildi", "can guvenligi", "patlama", "elektrik carp"];
  /** Phrases that raise urgency to "Yüksek". */
  const YUKSEK = ["tehlike", "tehlikeli", "kaza", "cocuk", "yasli", "okul", "hastane", "derin", "acik rogar", "dun gece", "3 gundur", "gundur", "haftadir"];

  /**
   * Classify a free-text request.
   * @param {string} text citizen text
   * @returns {{cat:object, aciliyet:string, eslesen:string[], guven:number}}
   */
  function classify(text) {
    const t = " " + norm(text) + " ";
    let best = null;
    let bestHits = [];
    for (const cat of CATEGORIES) {
      const hits = cat.kw.map(norm).filter((k) => t.includes(k));
      if (hits.length > bestHits.length) { best = cat; bestHits = hits; }
    }
    const cat = best || GENEL;
    let aciliyet = "Normal";
    const acilHits = ACIL.map(norm).filter((k) => t.includes(k));
    if (acilHits.length) aciliyet = "Acil";
    else if (YUKSEK.map(norm).some((k) => t.includes(k))) aciliyet = "Yüksek";
    const guven = best ? Math.min(0.95, 0.55 + bestHits.length * 0.15) : 0.3;
    return { cat, aciliyet, eslesen: bestHits.concat(acilHits), guven };
  }

  /** Earthquake damage report → priority score and colour. */
  function quakePriority(f) {
    const base = { enkaz: 100, agir: 60, orta: 30, hafif: 10 }[f.durum] || 0;
    let score = base;
    if (f.gaz) score += 25;
    if (f.yarali) score += 30;
    if (f.elektrik) score += 10;
    if (f.su) score += 5;
    if (f.hassas) score += 10;               // child / elderly / disabled people inside
    score += Math.min(Number(f.kisi) || 0, 10); // people living in the building
    const renk = score >= 90 ? "Kırmızı" : score >= 50 ? "Turuncu" : score >= 25 ? "Sarı" : "Yeşil";
    const mesaj = {
      "Kırmızı": "Hemen binayı boşaltın. Mutlaka ayrıca 112'yi arayın. Ekip yönlendirilir.",
      "Turuncu": "Binaya girmeyin. Ağır hasar şüphesi var, öncelikli hasar tespiti planlanır.",
      "Sarı": "Hasar tespit ekibi sıraya alındı. Çatlakları fotoğraflayın, binaya dikkatli girin.",
      "Yeşil": "Hafif hasar kaydı alındı. Rutin hasar tespiti kapsamında incelenecek.",
    }[renk];
    return { score, renk, mesaj };
  }

  /** Petition draft written from the classification result. */
  function draftPetition(p) {
    const tarih = new Date().toLocaleDateString("tr-TR");
    return [
      `${p.birim.toUpperCase()} MÜDÜRLÜĞÜ'NE`,
      "",
      `Konu: ${p.kategori}${p.mahalle ? " – " + p.mahalle + " Mahallesi" : ""}`,
      "",
      "Sayın Yetkili,",
      "",
      p.text.trim(),
      "",
      "Yukarıda belirttiğim konunun incelenerek gereğinin yapılmasını ve sonuç hakkında tarafıma bilgi verilmesini saygılarımla arz ederim.",
      "",
      `${tarih}`,
      `${p.ad || "Ad Soyad"}`,
    ].join("\n");
  }

  /** Document checklists for frequent applications (sample content, not legal advice). */
  const REHBER = [
    { ad: "İşyeri açma ve çalışma ruhsatı", belgeler: ["Kimlik fotokopisi", "Kira sözleşmesi veya tapu", "Vergi levhası", "İskân (yapı kullanma) izni", "Yangın güvenliği uygunluk belgesi", "Faaliyet konusuna göre ek belgeler"] },
    { ad: "Kaldırım / yol işgal izni", belgeler: ["Dilekçe", "İşyeri ruhsatı", "İşgal alanını gösteren kroki", "Vergi borcu yoktur yazısı"] },
    { ad: "Tadilat / tamirat bildirimi", belgeler: ["Dilekçe", "Tapu veya kira sözleşmesi", "Yapılacak işin kısa tarifi", "Apartman yönetim kararı (ortak alan etkilenirse)"] },
    { ad: "Sokak hayvanı bildirimi", belgeler: ["Konum bilgisi", "Fotoğraf (varsa)", "Hayvanın durumu (yaralı / saldırgan / sahipsiz)"] },
  ];

  global.BA = global.BA || {};
  Object.assign(global.BA, { norm, CATEGORIES, GENEL, classify, quakePriority, draftPetition, REHBER });
})(window);
