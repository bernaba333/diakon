/* Diakon real app, multi-school edition (v6). Needs supabase/004_schools.sql run once.
   Roles: super_admin (platform owner) > admin (one school) > servant > student. School link: ?s=<code> */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var CFG = window.DIAKON;
  var sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true } });

  var T = {
    ar: { appSub: "دياكون · شماس", login: "دخول", join: "انضمام للمدرسة", user: "اسم المستخدم", pass: "كلمة السر", enter: "دخول",
      userHint: "حروف إنجليزية صغيرة وأرقام، من ٣ لـ ٣٠ حرف", fullName: "الاسم رباعي", gender: "النوع", male: "ذكر", female: "أنثى",
      rank: "الرتبة الكنسية", year: "السنة الدراسية", mobile: "رقم الموبايل", parent: "موبايل ولي الأمر", sendReq: "إرسال الطلب",
      createdBy: "تم التطوير بواسطة", logout: "تسجيل الخروج", tMat: "المواد الدراسية", tReq: "طلبات الانضمام", tMe: "بياناتي", tAtt: "الحضور",
      tGrades: "التسميع والدرجات", tPoints: "النقاط والترتيب", tNotif: "الإشعارات", tSupport: "الدعم", tStudents: "الطلاب", tSettings: "الإعدادات",
      srvPanel: "لوحة الخادم",
      welcome: "أهلًا، ", ranks: ["لم يُرسم بعد", "إبصالتس (مرتل)", "أغنسطس (قارئ)", "إيبودياكون (مساعد شماس)"],
      pendingSent: "طلبك وصل للإدارة وهو قيد المراجعة. هتقدر تدخل أول ما الخادم المسؤول يوافق عليه.",
      pendingLogin: "حسابك لسه قيد المراجعة. هتقدر تدخل بعد موافقة الخادم.", rejected: "طلب الانضمام ده اترفض. كلّم الإدارة.",
      badLogin: "اسم المستخدم أو كلمة السر غلط.", taken: "اسم المستخدم ده مستخدم، اختار غيره.", badUser: "اسم المستخدم لازم حروف إنجليزية صغيرة وأرقام (٣ إلى ٣٠).",
      weak: "كلمة السر لازم ٨ حروف على الأقل.", needName: "اكتب الاسم الكامل واختار السنة.", netErr: "حصلت مشكلة في الاتصال. جرّب تاني.",
      noReq: "مفيش طلبات جديدة.", accept: "قبول", reject: "رفض", accepted: "اتقبل الطالب", rejectedT: "اترفض الطلب", noLessons: "لسه مفيش دروس.",
      reqRec: "مطلوب للتسميع", kinds: ["ملف PDF", "تسجيل صوتي", "فيديو", "نص"], noYear: "لسه ماتحددتش سنتك. كلّم الخادم.", open: "فتح", yearLbl: "السنة: " },
    en: { appSub: "Diakon · Deacon", login: "Sign in", join: "Join the school", user: "Username", pass: "Password", enter: "Sign in",
      userHint: "Lowercase English letters and numbers, 3 to 30 characters", fullName: "Full name (4 parts)", gender: "Gender", male: "Male", female: "Female",
      rank: "Church rank", year: "School year", mobile: "Mobile number", parent: "Parent's mobile", sendReq: "Send request",
      createdBy: "Created by", logout: "Sign out", tMat: "Study materials", tReq: "Join requests", tMe: "My info", tAtt: "Attendance",
      tGrades: "Recitation & grades", tPoints: "Points & ranking", tNotif: "Notifications", tSupport: "Support", tStudents: "Students", tSettings: "Settings",
      srvPanel: "Servant dashboard",
      welcome: "Welcome, ", ranks: ["Not yet ordained", "Ebsaltos (chanter)", "Agnostos (reader)", "Epidiakon (sub-deacon)"],
      pendingSent: "Your request reached the administration and is under review. You can sign in once the servant in charge approves it.",
      pendingLogin: "Your account is still under review. You can sign in after a servant approves it.", rejected: "This join request was rejected. Contact the administration.",
      badLogin: "Wrong username or password.", taken: "That username is taken. Choose another.", badUser: "Username must be lowercase English letters and numbers (3 to 30).",
      weak: "Password must be at least 8 characters.", needName: "Enter your full name and choose a year.", netErr: "Connection problem. Try again.",
      noReq: "No new requests.", accept: "Accept", reject: "Reject", accepted: "Student accepted", rejectedT: "Request rejected", noLessons: "No lessons yet.",
      reqRec: "Due for recitation", kinds: ["PDF file", "Audio", "Video", "Text"], noYear: "Your year isn't set yet. Ask a servant.", open: "Open", yearLbl: "Year: " }
  };
  var lang = "ar"; try { lang = localStorage.getItem("diakon-lang") || "ar"; } catch (e) {}
  var X = function () { return T[lang]; };
  var me = null, years = [], gender = "male", settings = {}, dev = {}, school = null, schoolCode = null, ctxId = null, joinNote = "", enterNote = "";
  var BASE = (location.protocol === "http:" || location.protocol === "https:") ? location.origin + location.pathname : "https://diakon.pinshti.com/";
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  var CROSS = '<span class="glyph" aria-hidden="true">Ⲇ</span>';
  var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pick = function (ar, en) { return lang === "ar" ? ar : (en || ar); };
  var toEmail = function (u) { return u.trim().toLowerCase() + "@diakon.local"; };
  var isStaff = function () { return !!me && (me.role === "servant" || me.role === "admin" || me.role === "super_admin"); };
  var isAdmin = function () { return !!me && (me.role === "admin" || me.role === "super_admin"); };   // admin level: edits the school
  var isSuper = function () { return !!me && me.role === "super_admin"; };
  var sid = function () { return isSuper() ? ctxId : (me && me.school_id); };   // the school being worked on (super: the one entered)
  var schoolLink = function (code) { return BASE + "?s=" + code; };
  var net = function () { return X().netErr; };

  var timers = [], camStream = null, scanTimer = null;
  function clearTimers() { timers.forEach(function (t) { clearInterval(t); }); timers = []; }
  function stopCam() { if (scanTimer) { clearInterval(scanTimer); scanTimer = null; } if (camStream) { camStream.getTracks().forEach(function (t) { t.stop(); }); camStream = null; } }
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2400); }
  function show(v) { clearTimers(); stopCam(); document.querySelectorAll(".view").forEach(function (s) { s.hidden = s.id !== "v-" + v; }); var el = $("v-" + v); if (el) el.scrollTop = 0; }
  function msg(text, ok) { var m = $("msg"); if (!text) { m.hidden = true; return; } m.textContent = text; m.className = "alert " + (ok ? "ok" : "warn"); m.hidden = false; }
  function rnd() { var a = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(a); return btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function isoDate(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function monday(d) { d = new Date(d); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoDate(d); }
  function fmtDT(s) { try { return new Date(s).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return s; } }
  function yname(id) { var y = years.filter(function (x) { return x.id === id; })[0]; return y ? pick(y.name_ar, y.name_en) : ""; }
  function yearOpts(sel) { return years.map(function (y) { return '<option value="' + esc(y.id) + '"' + (y.id === sel ? " selected" : "") + ">" + esc(pick(y.name_ar, y.name_en)) + "</option>"; }).join(""); }
  function total(w) { return (w.hymns || 0) + (w.coptic || 0) + (w.rites || 0) + (w.memorization || 0) + (w.liturgy_calm || 0) + (w.bonus || 0) - (w.deduction || 0) - (w.lateness || 0); }

  /* ---------- generic page + sheet ---------- */
  function body() { return $("page-body"); }
  function page(title, html) {
    $("page-title").textContent = title; var b = body(); b.onclick = b.onchange = b.oninput = b.onsubmit = null; b.innerHTML = html || ""; show("page"); return b;
  }
  function openSheet(html) { $("sheet-card").innerHTML = html; $("sheet").hidden = false; var c = $("sheet-card"); c.onclick = c.onchange = c.oninput = c.onsubmit = null; return c; }
  function closeSheet() { $("sheet").hidden = true; $("sheet-card").innerHTML = ""; }
  $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet") || e.target.closest("[data-close]")) closeSheet(); });
  function confirmSheet(text, yes) {
    var c = openSheet('<h3>' + esc(text) + '</h3><div class="pair"><button class="btn" type="button" id="cf-y">' + esc(pick("تأكيد", "Confirm")) + '</button><button class="btn ghost" type="button" data-close>' + esc(pick("إلغاء", "Cancel")) + "</button></div>");
    c.onclick = function (e) { if (e.target.closest("#cf-y")) { closeSheet(); yes(); } };
  }
  function field(id, label, val, type, extra) { return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><input id="' + id + '" type="' + (type || "text") + '" value="' + esc(val == null ? "" : val) + '" ' + (extra || "") + "></div>"; }

  function applyText() {
    var t = X(), d = document.documentElement;
    d.setAttribute("dir", lang === "ar" ? "rtl" : "ltr"); d.setAttribute("lang", lang);
    document.querySelectorAll("[data-i]").forEach(function (e) { var v = t[e.dataset.i]; if (typeof v === "string") e.textContent = v; });
    $("lang-lbl").textContent = lang === "ar" ? "English" : "العربية";
    document.querySelectorAll(".back").forEach(function (b) { b.innerHTML = '<i class="emo">' + (lang === "ar" ? "➡️" : "⬅️") + "</i>"; });
    $("school-name").textContent = pick(settings.school_name_ar, settings.school_name_en) || "";
    $("school-tag").textContent = pick(settings.tagline_ar, settings.tagline_en) || "";
    var logo = settings.logo_url ? '<img alt="" src="' + esc(settings.logo_url) + '">' : CROSS;
    $("logo-main").innerHTML = logo; $("logo-bar").innerHTML = logo;
    $("dev-phone").textContent = settings.dev_phone || CFG.devPhone;
    fillSelects();
    if (me) renderHome();
  }
  function fillSelects() {
    var t = X(), rk = $("j-rank"), i = rk.selectedIndex;
    rk.innerHTML = t.ranks.map(function (r, k) { return '<option value="' + esc(T.ar.ranks[k]) + '">' + esc(r) + "</option>"; }).join(""); if (i > 0) rk.selectedIndex = i;
    var jy = $("j-year"), yi = jy.selectedIndex;
    jy.innerHTML = yearOpts(); if (yi > 0) jy.selectedIndex = yi;
  }

  /* ---------- data ---------- */
  // settings = what the screens read: the school's branding + the platform developer's details
  function mergeSettings() {
    var s = school;
    settings = {
      school_name_ar: s ? s.name_ar : "دياكون", school_name_en: s ? s.name_en : "Diakon",
      tagline_ar: s ? s.tagline_ar : "منصة مدارس الشمامسة", tagline_en: s ? s.tagline_en : "Deacons' schools platform",
      church_ar: s && s.church_ar, church_en: s && s.church_en, logo_url: s && s.logo_url,
      notify_parent: s ? s.notify_parent : true, late_after_minutes: s ? s.late_after_minutes : 10,
      dev_phone: dev.dev_phone, dev_name: dev.dev_name
    };
  }
  // before login: global developer info + the school named in the link (branding and year list only)
  function loadPublic() {
    var p1 = sb.from("app_settings").select("*").eq("id", 1).maybeSingle().then(function (r) { dev = r.data || {}; }, function () {});
    var p2 = schoolCode ? sb.rpc("school_public", { p_code: schoolCode }).then(function (r) {
      school = r.data || null; years = (school && school.years) || [];
      joinNote = school ? "" : pick("المدرسة دي مش موجودة أو متوقفة دلوقتي. اطلب لينك المدرسة من الإدارة.", "This school does not exist or is switched off. Ask the administration for the school link.");
    }, function () {}) : Promise.resolve();
    return Promise.all([p1, p2]).then(mergeSettings);
  }
  // after login: the full row of the school we work in, plus its years
  function loadSchool(id) {
    if (!id) { school = null; years = []; mergeSettings(); return Promise.resolve(); }
    return Promise.all([sb.from("schools").select("*").eq("id", id).maybeSingle(), sb.from("years").select("*").eq("school_id", id).order("position")]).then(function (r) {
      school = r[0].data || null; years = r[1].data || []; mergeSettings();
    });
  }
  function loadProfile() {
    return sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session; if (!s) return null;
      return sb.from("profiles").select("*").eq("id", s.user.id).maybeSingle().then(function (p) { return p.data || null; });
    });
  }

  /* ---------- auth ---------- */
  function tab(join) {
    $("t-login").classList.toggle("on", !join); $("t-join").classList.toggle("on", join);
    $("login-form").style.display = join ? "none" : "flex"; $("join-form").style.display = join ? "flex" : "none"; msg("");
  }
  $("t-login").onclick = function () { tab(false); }; $("t-join").onclick = function () { tab(true); };
  document.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { gender = b.dataset.g; document.querySelectorAll("[data-g]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; });

  $("login-form").addEventListener("submit", function (e) {
    e.preventDefault(); var t = X(), u = $("l-user").value, p = $("l-pass").value; msg("");
    if (!u || !p) return;
    $("login-btn").disabled = true;
    sb.auth.signInWithPassword({ email: toEmail(u), password: p }).then(function (r) {
      if (r.error) { msg(t.badLogin); return null; }
      return loadProfile().then(function (pr) {
        if (!pr) { msg(t.badLogin); return sb.auth.signOut(); }
        if (pr.status === "pending") { msg(t.pendingLogin); return sb.auth.signOut(); }
        if (pr.status === "rejected") { msg(t.rejected); return sb.auth.signOut(); }
        $("l-pass").value = ""; return enter(pr).then(function (ok) { if (!ok) return sb.auth.signOut(); });
      });
    }).catch(function () { msg(t.netErr); }).then(function () { $("login-btn").disabled = false; });
  });

  $("join-form").addEventListener("submit", function (e) {
    e.preventDefault(); var t = X(), name = $("j-name").value.trim(), u = $("j-user").value.trim().toLowerCase(), p = $("j-pass").value, y = $("j-year").value;
    msg("");
    if (!school) { msg(joinNote || pick("ادخل من لينك مدرستك عشان تنضم.", "Open your school's link to join.")); return; }
    if (!name || !y) { msg(t.needName); return; }
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) { msg(t.badUser); return; }
    if (p.length < 8) { msg(t.weak); return; }
    $("join-btn").disabled = true;
    sb.auth.signUp({ email: toEmail(u), password: p }).then(function (r) {
      if (r.error) { msg(/registered|exists/i.test(r.error.message) ? t.taken : t.netErr); return null; }
      if (!r.data.session) { msg(t.netErr); return null; }   // email confirmation must be OFF in Supabase
      var uid = r.data.user.id;
      return sb.from("profiles").insert({ id: uid, username: u, school_id: school.id, full_name: name, role: "student", status: "pending", gender: gender,
        church_rank: $("j-rank").value, year_id: y, phone: $("j-phone").value.trim() || null, parent_phone: $("j-parent").value.trim() || null })
        .then(function (ins) {
          if (ins.error) { msg(/duplicate|unique/i.test(ins.error.message) ? t.taken : t.netErr); return sb.auth.signOut(); }
          return sb.auth.signOut().then(function () { tab(false); $("join-form").reset(); msg(t.pendingSent, true); });
        });
    }).catch(function () { msg(t.netErr); }).then(function () { $("join-btn").disabled = false; });
  });

  // after a successful sign-in: load the user's school, then show home. Resolves false when the school is switched off.
  function enter(pr) {
    me = pr; matYear = null; enterNote = ""; ctxId = isSuper() ? lsGet("diakon-ctx") : null;
    return loadSchool(isSuper() ? ctxId : pr.school_id).then(function () {
      if (!isSuper() && (!school || !school.active)) { me = null; enterNote = pick("المدرسة دي متوقفة دلوقتي. كلّم الإدارة.", "This school is switched off. Contact the administration."); msg(enterNote); return false; }
      if (isSuper() && ctxId && !school) { ctxId = null; lsSet("diakon-ctx", null); }
      applyText(); renderHome(); show("home"); return true;
    });
  }
  function logout() { sb.auth.signOut().then(function () { me = null; ctxId = null; school = null; years = []; boot(); }); }
  $("logout").onclick = logout;
  $("lang-btn").onclick = $("lang-btn2").onclick = function () { lang = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("diakon-lang", lang); } catch (e) {} applyText(); };

  /* ---------- home ---------- */
  var SCR = {};
  function renderHome() {
    var t = X(); if (!me) return;
    $("av").textContent = (me.full_name || "?").charAt(0);
    $("hello-name").textContent = t.welcome + (me.full_name || "").split(" ").slice(0, 2).join(" ");
    $("hello-sub").textContent = isSuper() ? pick("مالك المنصة", "Platform owner") : me.role === "admin" ? pick("مدير المدرسة", "School admin") : isStaff() ? t.srvPanel : (me.year_id ? t.yearLbl + yname(me.year_id) : t.noYear);
    $("bar-sub").textContent = (isSuper() && !school ? pick("لوحة مالك المنصة", "Platform owner") : pick(settings.school_name_ar, settings.school_name_en)) || "";
    var tiles = [];
    if (isSuper()) tiles.push(["🏫", pick("المدارس", "Schools"), "schools"]);
    if (isSuper() && !school) { tiles.push(["🛟", pick("رسائل الدعم", "Support inbox"), "support"], ["⚙️", pick("إعدادات المنصة", "Platform settings"), "platform"]); }
    else {
      tiles.push(["📚", t.tMat, "mat"]);
      if (isStaff()) tiles.push(["🙋", t.tReq, "req"], ["🧑‍🎓", t.tStudents, "students"]); else tiles.push(["🧑‍🎓", t.tMe, "me"]);
      tiles.push(["📅", t.tAtt, "att"], ["🎤", t.tGrades, "grades"], ["🏆", t.tPoints, "points"], ["🔔", t.tNotif, "notif"], ["🛟", t.tSupport, "support"]);
      if (isAdmin()) tiles.push(["⚙️", t.tSettings, "settings"]);
      if (isSuper()) tiles.push(["⚙️", pick("إعدادات المنصة", "Platform settings"), "platform"]);
    }
    $("tiles").innerHTML = tiles.map(function (x, i) { return '<button class="tile" type="button" data-t="' + i + '"><span class="ic emo">' + x[0] + "</span><span>" + esc(x[1]) + "</span></button>"; }).join("");
    $("tiles").onclick = function (e) { var b = e.target.closest("[data-t]"); if (!b) return; go(tiles[+b.dataset.t][2]); };
  }
  function go(name) {
    if (name === "mat") return openMat();
    if (name === "req") return openReq();
    if (SCR[name]) SCR[name]();
  }
  document.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { show(b.dataset.go); }; });

  /* ---------- curriculum (read + staff editing) ---------- */
  var matYear = null;
  function openMat() {
    var t = X(); show("mat");
    var wrap = $("mat-year-wrap"), sel = $("mat-year");
    if (isStaff()) {
      wrap.hidden = false; matYear = matYear || (years[0] && years[0].id);
      sel.innerHTML = yearOpts(matYear); if (matYear) sel.value = matYear;
      sel.onchange = function () { matYear = sel.value; loadMat(matYear); }; loadMat(matYear);
    } else { wrap.hidden = true; if (!me.year_id) { $("mat-list").innerHTML = '<div class="card muted">' + esc(t.noYear) + "</div>"; return; } loadMat(me.year_id); }
  }
  function loadMat(yearId) {
    var t = X(), box = $("mat-list"); box.innerHTML = "…";
    sb.from("subjects").select("*, lessons(*)").eq("year_id", yearId).order("position").then(function (r) {
      if (r.error) { box.innerHTML = '<div class="card muted">' + esc(t.netErr) + "</div>"; return; }
      var st = isAdmin(), subs = r.data || [];
      box.innerHTML = subs.map(function (s) {
        var ls = (s.lessons || []).sort(function (a, b) { return a.position - b.position; });
        return '<div class="card"><h3><i class="emo">' + esc(s.icon || "📘") + "</i> " + esc(pick(s.name_ar, s.name_en)) +
          (st ? ' <button class="mini-btn" type="button" data-addl="' + esc(s.id) + '" data-n="' + ls.length + '">＋ ' + esc(pick("درس", "Lesson")) + '</button> <button class="mini-btn bad" type="button" data-dels="' + esc(s.id) + '">🗑</button>' : "") + "</h3>" +
          (ls.length ? ls.map(function (l) {
            var k = ["pdf", "audio", "video", "text"].indexOf(l.kind); if (k < 0) k = 0;
            var link = l.url && /^https?:\/\//i.test(l.url) ? ' <a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(t.open) + "</a>" : "";
            return '<div class="row"><div class="t"><b>' + esc(l.title) + '</b><span class="muted">' + esc(t.kinds[k]) + link + "</span></div>" + (l.required_for_recitation ? '<span class="pill g">' + esc(t.reqRec) + "</span>" : "") +
              (st ? '<button class="mini-btn bad" type="button" data-dell="' + esc(l.id) + '">🗑</button>' : "") + "</div>";
          }).join("") : '<p class="muted" style="margin:0">' + esc(t.noLessons) + "</p>") + "</div>";
      }).join("") + (st ? '<div class="pair"><button class="btn ghost" type="button" data-adds="' + esc(yearId) + '" data-n="' + subs.length + '">＋ ' + esc(pick("مادة", "Subject")) + '</button><button class="btn ghost" type="button" data-addy="1">＋ ' + esc(pick("سنة دراسية", "School year")) + "</button></div>" : "");
    });
  }
  $("mat-list").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var d = b.dataset;
    if (d.addl) return lessonForm(d.addl, +d.n);
    if (d.adds) return subjectForm(d.adds, +d.n);
    if (d.addy) return yearForm();
    if (d.dels) return confirmSheet(pick("مسح المادة وكل دروسها؟", "Delete this subject and its lessons?"), function () { sb.from("subjects").delete().eq("id", d.dels).then(function (r) { toast(r.error ? net() : "✓"); loadMat(isStaff() ? matYear : me.year_id); }); });
    if (d.dell) return confirmSheet(pick("مسح الدرس؟", "Delete this lesson?"), function () { sb.from("lessons").delete().eq("id", d.dell).then(function (r) { toast(r.error ? net() : "✓"); loadMat(matYear); }); });
  });
  function lessonForm(subId, n) {
    var c = openSheet("<h3>" + esc(pick("درس جديد", "New lesson")) + "</h3>" + field("lf-t", pick("العنوان", "Title"), "") +
      '<div class="field"><label>' + esc(pick("النوع", "Type")) + '</label><select id="lf-k"><option value="pdf">PDF</option><option value="audio">' + esc(pick("صوت", "Audio")) + '</option><option value="video">' + esc(pick("فيديو", "Video")) + '</option><option value="text">' + esc(pick("نص", "Text")) + "</option></select></div>" +
      field("lf-u", pick("الرابط (Google Drive أو يوتيوب...)", "Link (Drive, YouTube…)"), "", "url", 'dir="ltr"') +
      '<label class="chk"><input type="checkbox" id="lf-r"> ' + esc(pick("مطلوب للتسميع", "Required for recitation")) + "</label>" +
      '<div class="pair"><button class="btn" type="button" id="lf-ok">' + esc(pick("حفظ", "Save")) + '</button><button class="btn ghost" type="button" data-close>' + esc(pick("إلغاء", "Cancel")) + "</button></div>");
    c.onclick = function (e) {
      if (!e.target.closest("#lf-ok")) return; var title = $("lf-t").value.trim(); if (!title) return;
      var u = $("lf-u").value.trim(); if (u && !/^https?:\/\//i.test(u)) { toast(pick("الرابط لازم يبدأ بـ https", "Link must start with https")); return; }
      sb.from("lessons").insert({ subject_id: subId, title: title, kind: $("lf-k").value, url: u || null, required_for_recitation: $("lf-r").checked, position: n + 1 }).then(function (r) { if (r.error) { toast(net()); return; } closeSheet(); loadMat(matYear); });
    };
  }
  function subjectForm(yearId, n) {
    var c = openSheet("<h3>" + esc(pick("مادة جديدة", "New subject")) + "</h3>" + field("sf-a", "الاسم بالعربي", "") + field("sf-e", "Name in English", "", "text", 'dir="ltr"') + field("sf-i", pick("أيقونة (إيموجي)", "Icon (emoji)"), "📘") +
      '<div class="pair"><button class="btn" type="button" id="sf-ok">' + esc(pick("حفظ", "Save")) + '</button><button class="btn ghost" type="button" data-close>' + esc(pick("إلغاء", "Cancel")) + "</button></div>");
    c.onclick = function (e) {
      if (!e.target.closest("#sf-ok")) return; var a = $("sf-a").value.trim(); if (!a) return;
      sb.from("subjects").insert({ year_id: yearId, name_ar: a, name_en: $("sf-e").value.trim() || a, icon: $("sf-i").value.trim() || "📘", position: n + 1 }).then(function (r) { if (r.error) { toast(net()); return; } closeSheet(); loadMat(matYear); });
    };
  }
  function yearForm() {
    var c = openSheet("<h3>" + esc(pick("سنة دراسية جديدة", "New school year")) + "</h3>" + field("yf-a", "الاسم بالعربي", "") + field("yf-e", "Name in English", "", "text", 'dir="ltr"') +
      '<div class="pair"><button class="btn" type="button" id="yf-ok">' + esc(pick("حفظ", "Save")) + '</button><button class="btn ghost" type="button" data-close>' + esc(pick("إلغاء", "Cancel")) + "</button></div>");
    c.onclick = function (e) {
      if (!e.target.closest("#yf-ok")) return; var a = $("yf-a").value.trim(); if (!a) return;
      sb.from("years").insert({ school_id: sid(), name_ar: a, name_en: $("yf-e").value.trim() || a, position: years.length + 1 }).select().single().then(function (r) {
        if (r.error) { toast(/duplicate|unique/i.test(r.error.message) ? pick("السنة دي موجودة", "Year exists") : net()); return; }
        closeSheet(); loadSchool(sid()).then(function () { matYear = r.data.id; openMat(); });
      });
    };
  }

  /* ---------- join requests (servants) ---------- */
  function openReq() { show("req"); loadReq(); }
  function loadReq() {
    var t = X(), box = $("req-list"); box.innerHTML = "…";
    sb.from("profiles").select("*").eq("school_id", sid()).eq("status", "pending").order("created_at").then(function (r) {
      if (r.error) { box.innerHTML = '<p class="muted">' + esc(t.netErr) + "</p>"; return; }
      var rows = r.data || [];
      box.innerHTML = rows.length ? rows.map(function (p) {
        return '<div class="stu"><div class="mini">' + esc((p.full_name || "?").charAt(0)) + '</div><div class="t"><b>' + esc(p.full_name) + '</b><span class="muted">' + esc(yname(p.year_id)) + (p.church_rank ? " · " + esc(p.church_rank) : "") + ' · <span dir="ltr">' + esc(p.username) + '</span></span></div>' +
          '<div class="tog"><button type="button" class="p on" data-ok="' + esc(p.id) + '">' + esc(t.accept) + '</button><button type="button" class="a" data-no="' + esc(p.id) + '">' + esc(t.reject) + "</button></div></div>";
      }).join("") : '<p class="muted" style="margin:0;text-align:center">' + esc(t.noReq) + "</p>";
    });
  }
  $("req-list").addEventListener("click", function (e) {
    var t = X(), ok = e.target.closest("[data-ok]"), no = e.target.closest("[data-no]"), id = ok ? ok.dataset.ok : (no ? no.dataset.no : null);
    if (!id) return;
    sb.from("profiles").update({ status: ok ? "active" : "rejected" }).eq("id", id).then(function (r) {
      if (r.error) { toast(t.netErr); return; } toast(ok ? t.accepted : t.rejectedT); loadReq();
    });
  });

  /* ================= ATTENDANCE ================= */
  var STATUS = { present: ["✅", "حاضر", "Present", "ok"], late: ["⏰", "متأخر", "Late", "warn"], absent: ["❌", "غائب", "Absent", "bad"] };
  var stLabel = function (s) { var x = STATUS[s]; return x ? x[0] + " " + pick(x[1], x[2]) : "—"; };
  SCR.att = function () { if (isStaff()) attStaff(); else attStudent(); };

  function attStaff() {
    var b = page(pick("الحضور", "Attendance"), '<div class="card muted">…</div>');
    sb.from("sessions").select("*").in("year_id", years.map(function (y) { return y.id; })).is("ended_at", null).order("started_at", { ascending: false }).limit(1).then(function (r) {
      if (r.error) { b.innerHTML = '<div class="card muted">' + esc(net()) + "</div>"; return; }
      var s = (r.data || [])[0]; if (s) attLive(s); else attStart();
    });
  }
  function attStart() {
    var b = page(pick("الحضور", "Attendance"),
      '<div class="card"><h3>' + esc(pick("بدء حصة جديدة", "Start a new session")) + '</h3><div class="field"><label for="at-year">' + esc(X().year) + '</label><select id="at-year">' + yearOpts(me.year_id || (years[0] && years[0].id)) + '</select></div>' +
      '<p class="muted">' + esc(pick("هيظهر كود QR بيتغيّر كل ١٥ ثانية، والطالب يمسحه من تطبيقه.", "A QR code that changes every 15 s will appear; students scan it from their app.")) + '</p>' +
      '<button class="btn" type="button" id="at-open">' + esc(pick("بدء الحصة", "Start session")) + "</button></div>");
    b.onclick = function (e) {
      if (!e.target.closest("#at-open")) return; var yid = $("at-year").value; if (!yid) return;
      sb.from("sessions").insert({ year_id: yid, opened_by: me.id, token: rnd() }).select().single().then(function (r) { if (r.error) { toast(net()); return; } attLive(r.data); });
    };
  }
  function attLive(s) {
    var students = [], map = {}, cur = s.token, lastRot = Date.now(), rotWarned = false;
    var b = page(pick("الحضور", "Attendance"),
      '<div class="card" style="text-align:center"><h3>' + esc(yname(s.year_id)) + '</h3><div class="qrbox" id="qr"></div><div class="muted" id="qr-left"></div>' +
      '<div class="stats3"><span class="pill ok">✅ <b id="c-p">0</b></span><span class="pill warn">⏰ <b id="c-l">0</b></span><span class="pill bad">❌ <b id="c-a">0</b></span></div></div>' +
      '<div class="card"><h3>' + esc(pick("الطلاب (اضغط لتغيير الحالة)", "Students (tap to change)")) + '</h3><div id="at-list" class="muted">…</div></div>' +
      '<button class="btn ghost" type="button" id="at-end">' + esc(pick("إنهاء الحصة", "End session")) + "</button>");
    function drawQR() {
      try { var q = window.qrcode(0, "M"); q.addData("DIAKON|" + s.id + "|" + cur); q.make(); $("qr").innerHTML = q.createSvgTag({ cellSize: 6, margin: 3, scalable: true }); }
      catch (e) { $("qr").textContent = "QR ✗"; }
    }
    function renderList() {
      var p = 0, l = 0, a = 0;
      $("at-list").innerHTML = students.map(function (st) {
        var x = map[st.id]; if (x === "present") p++; else if (x === "late") l++; else if (x === "absent") a++;
        return '<div class="row" data-st="' + esc(st.id) + '"><div class="t"><b>' + esc(st.full_name) + '</b></div><span class="pill ' + (x ? STATUS[x][3] : "") + '">' + esc(x ? stLabel(x) : "—") + "</span></div>";
      }).join("") || esc(pick("مفيش طلاب في السنة دي.", "No students in this year."));
      $("c-p").textContent = p; $("c-l").textContent = l; $("c-a").textContent = a;
    }
    function pollAtt() {
      sb.from("attendance").select("student_id,status").eq("session_id", s.id).then(function (r) {
        if (r.error) return; map = {}; (r.data || []).forEach(function (x) { map[x.student_id] = x.status; }); renderList();
      });
    }
    drawQR();
    sb.from("profiles").select("id,full_name").eq("year_id", s.year_id).eq("role", "student").eq("status", "active").order("full_name").then(function (r) { students = r.data || []; pollAtt(); });
    timers.push(setInterval(function () {
      var left = 15 - Math.floor((Date.now() - lastRot) / 1000); if (left < 0) left = 0;
      $("qr-left").textContent = pick("الكود يتغيّر بعد ", "Code changes in ") + left + pick(" ث", " s");
    }, 1000));
    timers.push(setInterval(function () {
      var nt = rnd();
      sb.rpc("rotate_token", { p_session: s.id, p_token: nt }).then(function (r) {
        if (r.error) { if (!rotWarned) { rotWarned = true; toast(pick("شغّل ملف 004_schools.sql في Supabase", "Run 004_schools.sql in Supabase")); } return; }
        cur = nt; lastRot = Date.now(); drawQR();
      });
    }, 15000));
    timers.push(setInterval(pollAtt, 4000));
    b.onclick = function (e) {
      var row = e.target.closest("[data-st]");
      if (row) {
        var id = row.dataset.st, now = map[id], nxt = { undefined: "present", present: "late", late: "absent" }[now];
        var done = function (r) { if (r && r.error) toast(net()); else pollAtt(); };
        if (!nxt) { sb.from("attendance").delete().eq("session_id", s.id).eq("student_id", id).then(done); }
        else { sb.from("attendance").upsert({ session_id: s.id, student_id: id, status: nxt, source: "manual" }, { onConflict: "session_id,student_id" }).then(done); }
        return;
      }
      if (e.target.closest("#at-end")) {
        confirmSheet(pick("إنهاء الحصة وتسجيل الباقي غائبين؟", "End the session and mark the rest absent?"), function () {
          sb.from("sessions").update({ ended_at: new Date().toISOString() }).eq("id", s.id).then(function (r) {
            if (r.error) { toast(net()); return; }
            var rows = students.filter(function (st) { return !map[st.id]; }).map(function (st) { return { session_id: s.id, student_id: st.id, status: "absent", source: "manual" }; });
            var fin = function () { toast("✓"); attStart(); };
            if (rows.length) sb.from("attendance").upsert(rows, { onConflict: "session_id,student_id", ignoreDuplicates: true }).then(fin); else fin();
          });
        });
      }
    };
  }

  function attStudent() {
    var b = page(pick("الحضور", "Attendance"),
      '<div class="card" style="text-align:center"><h3>' + esc(pick("مسح كود الحضور", "Scan attendance code")) + '</h3><div class="camwrap" id="camwrap" hidden><video id="cam" playsinline muted></video><div class="camframe"></div></div>' +
      '<div class="alert warn" id="scan-msg" hidden></div><button class="btn" type="button" id="scan-go">📷 ' + esc(pick("فتح الكاميرا", "Open camera")) + '</button></div>' +
      '<div class="card"><h3>' + esc(pick("سجل حضورك", "Your attendance")) + '</h3><div id="hist" class="muted">…</div></div>');
    function say(text, ok) { var m = $("scan-msg"); if (!m) return; if (!text) { m.hidden = true; return; } m.textContent = text; m.className = "alert " + (ok ? "ok" : "warn"); m.hidden = false; }
    function hist() {
      sb.from("attendance").select("status,checked_at").eq("student_id", me.id).order("checked_at", { ascending: false }).limit(20).then(function (r) {
        var h = $("hist"); if (!h) return;
        h.innerHTML = (r.data || []).map(function (x) { return '<div class="row"><div class="t"><b>' + esc(fmtDT(x.checked_at)) + '</b></div><span class="pill ' + STATUS[x.status][3] + '">' + esc(stLabel(x.status)) + "</span></div>"; }).join("") || esc(pick("لسه ماسجلتش حضور.", "No attendance yet."));
      });
    }
    var errs = { not_active_student: ["حسابك مش مفعّل كطالب", "Your account is not an active student"], no_open_session: ["مفيش حصة مفتوحة دلوقتي", "No open session right now"], wrong_year: ["الحصة دي لسنة تانية", "This session is for another year"],
      bad_or_expired_code: ["الكود انتهى، امسح الكود الجديد", "Code expired, scan the new one"], already_checked_in: ["اتسجّل حضورك قبل كده", "You already checked in"] };
    function handle(txt) {
      var p = String(txt).split("|"); if (p[0] !== "DIAKON" || p.length < 3) { say(pick("ده مش كود حضور بتاع دياكون", "Not a Diakon attendance code")); return; }
      stopCam(); $("camwrap").hidden = true; say(pick("جاري تسجيل الحضور…", "Checking in…"), true);
      sb.rpc("check_in", { p_session: p[1], p_token: p.slice(2).join("|") }).then(function (r) {
        if (r.error || !r.data) { say(net()); return; }
        if (r.data.ok) { say((r.data.status === "late" ? "⏰ " + pick("اتسجّل حضورك (متأخر)", "Checked in (late)") : "✅ " + pick("اتسجّل حضورك", "Checked in")), true); hist(); }
        else { var e = errs[r.data.error]; say(e ? pick(e[0], e[1]) : net()); }
      });
    }
    function start() {
      say("");
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say(pick("المتصفح ده مش بيدعم الكاميرا", "This browser has no camera support")); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }).then(function (st) {
        stopCam(); camStream = st; var v = $("cam"); $("camwrap").hidden = false; v.srcObject = st; v.play();
        var cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), busy = false;
        var det = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
        scanTimer = setInterval(function () {
          if (busy || !v.videoWidth) return; busy = true;
          var fin = function (txt) { busy = false; if (txt) handle(txt); };
          if (det) { det.detect(v).then(function (c) { fin(c[0] && c[0].rawValue); }).catch(function () { fin(null); }); }
          else { cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0); var im = cx.getImageData(0, 0, cv.width, cv.height); var q = window.jsQR && window.jsQR(im.data, im.width, im.height, { inversionAttempts: "dontInvert" }); fin(q && q.data); }
        }, 300);
      }).catch(function () { say(pick("اسمح للمتصفح باستخدام الكاميرا وجرّب تاني", "Allow camera access and try again")); });
    }
    b.onclick = function (e) { if (e.target.closest("#scan-go")) start(); };
    hist();
  }

  /* ================= GRADES / POINTS ================= */
  var FIELDS = [["hymns", "الألحان", "Hymns"], ["coptic", "اللغة القبطية", "Coptic"], ["rites", "الطقس", "Rites"], ["memorization", "المحفوظات", "Memorization"], ["liturgy_calm", "الهدوء في القداس", "Calm in liturgy"]];
  SCR.grades = function () { if (isStaff()) gradesEntry(); else myGrades(); };

  function myGrades() {
    var b = page(pick("التسميع والدرجات", "Recitation & grades"), '<div class="card muted">…</div>');
    sb.from("weekly_points").select("*").eq("student_id", me.id).order("week_start", { ascending: false }).limit(12).then(function (r) {
      var rows = r.data || [];
      b.innerHTML = rows.length ? rows.map(function (w) {
        return '<div class="card"><h3>' + esc(pick("أسبوع ", "Week of ")) + esc(w.week_start) + ' <span class="pill g">' + total(w) + "</span></h3>" +
          '<div class="row"><div class="t">' + esc(pick("الحضور في الميعاد", "On time")) + '</div><span>' + (w.on_time ? "✅" : "—") + "</span></div>" +
          FIELDS.map(function (f) { return '<div class="row"><div class="t">' + esc(pick(f[1], f[2])) + "</div><b>" + (w[f[0]] || 0) + "/10</b></div>"; }).join("") +
          (w.bonus ? '<div class="row"><div class="t">' + esc(pick("إضافي", "Bonus")) + "</div><b>+" + w.bonus + "</b></div>" : "") +
          (w.deduction ? '<div class="row"><div class="t">' + esc(pick("خصم", "Deduction")) + "</div><b>−" + w.deduction + "</b></div>" : "") +
          (w.lateness ? '<div class="row"><div class="t">' + esc(pick("تأخير", "Lateness")) + "</div><b>−" + w.lateness + "</b></div>" : "") + "</div>";
      }).join("") : '<div class="card muted">' + esc(pick("لسه مفيش درجات.", "No grades yet.")) + "</div>";
    });
  }

  function gradesEntry() {
    var yid = matYear || me.year_id || (years[0] && years[0].id), wk = monday(new Date()), students = [], pts = {};
    var b = page(pick("التسميع والدرجات", "Recitation & grades"),
      '<div class="card"><div class="pair"><div class="field"><label for="g-year">' + esc(X().year) + '</label><select id="g-year">' + yearOpts(yid) + '</select></div>' +
      '<div class="field"><label for="g-week">' + esc(pick("الأسبوع (بداية)", "Week start")) + '</label><input id="g-week" type="date" value="' + wk + '"></div></div></div><div class="card" id="g-list">…</div>');
    function load() {
      yid = $("g-year").value; wk = monday($("g-week").value || new Date()); $("g-week").value = wk;
      Promise.all([
        sb.from("profiles").select("id,full_name").eq("year_id", yid).eq("role", "student").eq("status", "active").order("full_name"),
        sb.from("weekly_points").select("*").eq("week_start", wk)
      ]).then(function (r) {
        students = (r[0].data || []); pts = {}; (r[1].data || []).forEach(function (w) { pts[w.student_id] = w; });
        $("g-list").innerHTML = students.map(function (s) { var w = pts[s.id]; return '<div class="row" data-s="' + esc(s.id) + '"><div class="t"><b>' + esc(s.full_name) + '</b></div><span class="pill ' + (w ? "g" : "") + '">' + (w ? total(w) : "—") + "</span></div>"; }).join("") || esc(pick("مفيش طلاب.", "No students."));
      });
    }
    function editor(s) {
      var w = pts[s.id] || {};
      var c = openSheet("<h3>" + esc(s.full_name) + "</h3>" +
        '<label class="chk"><input type="checkbox" id="e-ot"' + (w.on_time ? " checked" : "") + "> " + esc(pick("حضر في الميعاد", "Arrived on time")) + "</label>" +
        '<div class="grid2">' + FIELDS.map(function (f) { return field("e-" + f[0], pick(f[1], f[2]) + " (0-10)", w[f[0]] || 0, "number", 'min="0" max="10" inputmode="numeric"'); }).join("") +
        field("e-bonus", pick("إضافي", "Bonus"), w.bonus || 0, "number", 'inputmode="numeric"') + field("e-ded", pick("خصم", "Deduction"), w.deduction || 0, "number", 'min="0" inputmode="numeric"') + field("e-late", pick("تأخير", "Lateness"), w.lateness || 0, "number", 'min="0" inputmode="numeric"') + "</div>" +
        '<div class="pair"><button class="btn" type="button" id="e-ok">' + esc(pick("حفظ", "Save")) + '</button><button class="btn ghost" type="button" data-close>' + esc(pick("إلغاء", "Cancel")) + "</button></div>");
      c.onclick = function (e) {
        if (!e.target.closest("#e-ok")) return;
        var n = function (id, lo, hi) { var v = parseInt($(id).value, 10); if (isNaN(v)) v = 0; if (lo != null && v < lo) v = lo; if (hi != null && v > hi) v = hi; return v; };
        var row = { student_id: s.id, week_start: wk, on_time: $("e-ot").checked, bonus: n("e-bonus"), deduction: n("e-ded", 0), lateness: n("e-late", 0) };
        FIELDS.forEach(function (f) { row[f[0]] = n("e-" + f[0], 0, 10); });
        sb.from("weekly_points").upsert(row, { onConflict: "student_id,week_start" }).then(function (r) { if (r.error) { toast(net()); return; } closeSheet(); toast("✓"); load(); });
      };
    }
    b.onchange = function (e) { if (e.target.id === "g-year" || e.target.id === "g-week") load(); };
    b.onclick = function (e) { var row = e.target.closest("[data-s]"); if (!row) return; var s = students.filter(function (x) { return x.id === row.dataset.s; })[0]; if (s) editor(s); };
    load();
  }

  SCR.points = function () {
    var yid = isStaff() ? (matYear || (years[0] && years[0].id)) : me.year_id, mode = "week";
    var b = page(pick("النقاط والترتيب", "Points & ranking"),
      (isStaff() ? '<div class="card"><div class="field"><label for="r-year">' + esc(X().year) + '</label><select id="r-year">' + yearOpts(yid) + "</select></div></div>" : "") +
      '<div class="tabs"><button type="button" class="on" data-m="week">' + esc(pick("هذا الأسبوع", "This week")) + '</button><button type="button" data-m="all">' + esc(pick("الإجمالي", "All time")) + '</button></div><div class="card" id="r-list">…</div>');
    function load() {
      if (!yid) { $("r-list").textContent = X().noYear; return; }
      var from = mode === "week" ? monday(new Date()) : "2000-01-01", to = mode === "week" ? isoDate(new Date(Date.now() + 864e5)) : "2100-01-01";
      sb.rpc("class_ranking", { p_year: yid, p_from: from, p_to: to }).then(function (r) {
        if (r.error) { $("r-list").textContent = net(); return; }
        var medal = ["🥇", "🥈", "🥉"];
        $("r-list").innerHTML = (r.data || []).map(function (x, i) {
          return '<div class="row' + (x.student_id === me.id ? " me" : "") + '"><div class="t"><b>' + (medal[i] || (i + 1) + ".") + " " + esc(x.full_name) + "</b></div><span class=\"pill g\">" + x.total + "</span></div>";
        }).join("") || esc(pick("لسه مفيش نقاط.", "No points yet."));
      });
    }
    b.onclick = function (e) { var m = e.target.closest("[data-m]"); if (!m) return; mode = m.dataset.m; b.querySelectorAll("[data-m]").forEach(function (x) { x.classList.toggle("on", x === m); }); load(); };
    b.onchange = function (e) { if (e.target.id === "r-year") { yid = e.target.value; load(); } };
    load();
  };

  /* ================= MY INFO ================= */
  SCR.me = function () {
    var t = X();
    var b = page(t.tMe, '<div class="card"><div class="row"><div class="t"><b>' + esc(me.full_name) + '</b><span class="muted" dir="ltr">' + esc(me.username) + "</span></div></div>" +
      '<div class="row"><div class="t">' + esc(t.year) + "</div><b>" + esc(yname(me.year_id) || "—") + "</b></div></div>" +
      '<div class="card"><div class="field"><label for="m-rank">' + esc(t.rank) + '</label><select id="m-rank">' + T.ar.ranks.map(function (r, k) { return '<option value="' + esc(r) + '"' + (me.church_rank === r ? " selected" : "") + ">" + esc(t.ranks[k]) + "</option>"; }).join("") + "</select></div>" +
      field("m-phone", t.mobile, me.phone, "tel", 'class="tel"') + field("m-parent", t.parent, me.parent_phone, "tel", 'class="tel"') +
      '<button class="btn" type="button" id="m-save">' + esc(pick("حفظ", "Save")) + "</button></div>" +
      '<div class="card"><h3>' + esc(pick("تغيير كلمة السر", "Change password")) + "</h3>" + field("m-pw", t.pass, "", "password", 'minlength="8" autocomplete="new-password"') + '<button class="btn ghost" type="button" id="m-pwb">' + esc(pick("تغيير", "Change")) + "</button></div>");
    b.onclick = function (e) {
      if (e.target.closest("#m-save")) {
        var d = { church_rank: $("m-rank").value, phone: $("m-phone").value.trim() || null, parent_phone: $("m-parent").value.trim() || null };
        sb.from("profiles").update(d).eq("id", me.id).then(function (r) { if (r.error) { toast(net()); return; } for (var k in d) me[k] = d[k]; toast("✓"); });
      }
      if (e.target.closest("#m-pwb")) {
        var p = $("m-pw").value; if (p.length < 8) { toast(t.weak); return; }
        sb.auth.updateUser({ password: p }).then(function (r) { toast(r.error ? net() : "✓"); $("m-pw").value = ""; });
      }
    };
  };

  /* ================= STUDENTS (staff) ================= */
  SCR.students = function () {
    var yid = "all", list = [], q = "";
    var b = page(X().tStudents, '<div class="card"><div class="pair"><div class="field"><label for="s-year">' + esc(X().year) + '</label><select id="s-year"><option value="all">' + esc(pick("كل السنين", "All years")) + "</option>" + yearOpts() + '</select></div>' +
      '<div class="field"><label for="s-q">' + esc(pick("بحث بالاسم", "Search name")) + '</label><input id="s-q" type="text"></div></div></div><div class="card" id="s-list">…</div>');
    function render() {
      var rows = list.filter(function (p) { return !q || (p.full_name || "").toLowerCase().indexOf(q) >= 0 || (p.username || "").indexOf(q) >= 0; });
      $("s-list").innerHTML = rows.slice(0, 200).map(function (p) {
        return '<div class="stu" data-p="' + esc(p.id) + '"><div class="mini">' + esc((p.full_name || "?").charAt(0)) + '</div><div class="t"><b>' + esc(p.full_name) + '</b><span class="muted">' + esc(yname(p.year_id)) + (p.role !== "student" ? " · " + esc(p.role) : "") + (p.status === "rejected" ? " · ⛔" : "") + "</span></div></div>";
      }).join("") || esc(pick("مفيش نتائج.", "No results.")); if (rows.length > 200) $("s-list").insertAdjacentHTML("beforeend", '<p class="muted">' + esc(pick("اكتب في البحث لتضييق النتائج.", "Type in search to narrow results.")) + "</p>");
    }
    function load() {
      var qy = sb.from("profiles").select("*").eq("school_id", sid()).neq("status", "pending").order("full_name"); if (yid !== "all") qy = qy.eq("year_id", yid); if (!isAdmin()) qy = qy.eq("role", "student"); else qy = qy.neq("role", "super_admin");
      qy.then(function (r) { list = r.data || []; render(); });
    }
    function detail(p) {
      var c = openSheet("<h3>" + esc(p.full_name) + '</h3><p class="muted" dir="ltr">' + esc(p.username) + "</p>" +
        (p.phone ? '<div class="row"><div class="t">' + esc(X().mobile) + '</div><a dir="ltr" href="tel:' + esc(p.phone) + '">' + esc(p.phone) + "</a></div>" : "") +
        (p.parent_phone ? '<div class="row"><div class="t">' + esc(X().parent) + '</div><a dir="ltr" href="tel:' + esc(p.parent_phone) + '">' + esc(p.parent_phone) + "</a></div>" : "") +
        '<div class="field"><label for="d-year">' + esc(X().year) + '</label><select id="d-year">' + yearOpts(p.year_id) + "</select></div>" +
        '<div class="field"><label for="d-st">' + esc(pick("الحالة", "Status")) + '</label><select id="d-st"><option value="active"' + (p.status === "active" ? " selected" : "") + ">" + esc(pick("مفعّل", "Active")) + '</option><option value="rejected"' + (p.status === "rejected" ? " selected" : "") + ">" + esc(pick("موقوف", "Suspended")) + "</option></select></div>" +
        (isAdmin() && p.id !== me.id ? '<div class="field"><label for="d-role">' + esc(pick("الدور", "Role")) + '</label><select id="d-role"><option value="student"' + (p.role === "student" ? " selected" : "") + ">" + esc(pick("طالب", "Student")) + '</option><option value="servant"' + (p.role === "servant" ? " selected" : "") + ">" + esc(pick("خادم", "Servant")) + '</option><option value="admin"' + (p.role === "admin" ? " selected" : "") + ">" + esc(pick("مدير", "Admin")) + "</option></select></div>" : "") +
        '<div class="pair"><button class="btn" type="button" id="d-ok">' + esc(pick("حفظ", "Save")) + '</button><button class="btn ghost" type="button" data-close>' + esc(pick("إلغاء", "Cancel")) + "</button></div>");
      c.onclick = function (e) {
        if (!e.target.closest("#d-ok")) return;
        var d = { year_id: $("d-year").value || null, status: p.id === me.id ? "active" : $("d-st").value }; if ($("d-role")) d.role = $("d-role").value;
        sb.from("profiles").update(d).eq("id", p.id).then(function (r) { if (r.error) { toast(net()); return; } closeSheet(); toast("✓"); load(); });
      };
    }
    b.onchange = function (e) { if (e.target.id === "s-year") { yid = e.target.value; load(); } };
    b.oninput = function (e) { if (e.target.id === "s-q") { q = e.target.value.trim().toLowerCase(); render(); } };
    b.onclick = function (e) { var r = e.target.closest("[data-p]"); if (!r) return; var p = list.filter(function (x) { return x.id === r.dataset.p; })[0]; if (p) detail(p); };
    load();
  };

  /* ================= NOTIFICATIONS ================= */
  SCR.notif = function () {
    var b = page(X().tNotif,
      (isStaff() ? '<div class="card"><h3>' + esc(pick("إرسال إشعار", "Send a notification")) + '</h3><div class="field"><label for="n-year">' + esc(X().year) + '</label><select id="n-year">' + yearOpts() + "</select></div>" + field("n-t", pick("العنوان", "Title"), "") +
        '<div class="field"><label for="n-b">' + esc(pick("النص", "Message")) + '</label><textarea id="n-b" rows="3"></textarea></div><button class="btn" type="button" id="n-send">' + esc(pick("إرسال", "Send")) + "</button></div>" : "") +
      '<div class="card" id="n-list">…</div>');
    function load() {
      (isStaff() ? sb.from("notifications").select("*").in("year_id", years.map(function (y) { return y.id; })) : sb.from("notifications").select("*")).order("created_at", { ascending: false }).limit(40).then(function (r) {
        var l = $("n-list"); if (!l) return;
        l.innerHTML = (r.data || []).map(function (n) {
          return '<div class="row"><div class="t"><b>' + esc(n.title) + "</b>" + (n.body ? '<span class="muted">' + esc(n.body) + "</span>" : "") + '<span class="muted">' + esc(fmtDT(n.created_at)) + (n.year_id ? " · " + esc(yname(n.year_id)) : "") + "</span></div></div>";
        }).join("") || esc(pick("مفيش إشعارات.", "No notifications."));
      });
    }
    b.onclick = function (e) {
      if (!e.target.closest("#n-send")) return; var t = $("n-t").value.trim(); if (!t) return;
      sb.from("notifications").insert({ year_id: $("n-year").value, title: t, body: $("n-b").value.trim() || null }).then(function (r) { if (r.error) { toast(net()); return; } $("n-t").value = ""; $("n-b").value = ""; toast("✓"); load(); });
    };
    load();
  };

  /* ================= SUPPORT ================= */
  SCR.support = function () {
    var ph = (settings.dev_phone || CFG.devPhone || "").replace(/\D/g, ""), wa = ph.indexOf("0") === 0 ? "2" + ph : ph;
    var b = page(X().tSupport,
      '<div class="card" style="text-align:center"><div class="logo" style="width:72px;height:72px;margin:0 auto 10px"><img alt="" src="pinshti-dev-logo.png"></div><b>Pinshti Solutions &amp; Software</b>' +
      '<p class="muted" dir="ltr">' + esc(settings.dev_phone || CFG.devPhone) + '</p><div class="pair"><a class="btn" href="tel:' + esc(ph) + '">📞 ' + esc(pick("اتصال", "Call")) + '</a><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/' + esc(wa) + '">💬 WhatsApp</a></div></div>' +
      '<div class="card"><h3>' + esc(pick("ابعت رسالة للمطوّر", "Message the developer")) + "</h3>" + field("sp-t", pick("الموضوع", "Topic"), "") + '<div class="field"><label for="sp-m">' + esc(pick("الرسالة", "Message")) + '</label><textarea id="sp-m" rows="4"></textarea></div><button class="btn" type="button" id="sp-send">' + esc(pick("إرسال", "Send")) + "</button></div>" +
      (isSuper() ? '<div class="card"><h3>' + esc(pick("الرسائل الواردة", "Inbox")) + '</h3><div id="sp-list">…</div></div>' : ""));
    b.onclick = function (e) {
      if (!e.target.closest("#sp-send")) return; var m = $("sp-m").value.trim(); if (!m) return;
      sb.from("support_messages").insert({ from_user: me.id, topic: $("sp-t").value.trim() || null, message: m }).then(function (r) { if (r.error) { toast(net()); return; } $("sp-m").value = ""; $("sp-t").value = ""; toast("✓ " + pick("اتبعتت", "Sent")); if (isSuper()) inbox(); });
    };
    function inbox() {
      sb.from("support_messages").select("*, profiles:from_user(full_name,username,phone,school_id)").order("created_at", { ascending: false }).limit(30).then(function (r) {
        var l = $("sp-list"); if (!l) return;
        l.innerHTML = (r.data || []).map(function (m) {
          var p = m.profiles || {};
          return '<div class="row"><div class="t"><b>' + esc(p.full_name || "?") + (m.topic ? " · " + esc(m.topic) : "") + "</b><span>" + esc(m.message) + '</span><span class="muted">' + esc(fmtDT(m.created_at)) + (p.phone ? ' · <a dir="ltr" href="tel:' + esc(p.phone) + '">' + esc(p.phone) + "</a>" : "") + "</span></div></div>";
        }).join("") || esc(pick("مفيش رسائل.", "No messages."));
      });
    }
    if (isSuper()) inbox();
  };

  /* ================= SETTINGS (school admin) ================= */
  SCR.settings = function () {
    var s = school || {};
    var b = page(X().tSettings, '<div class="card">' + field("st-na", "اسم المدرسة بالعربي", s.name_ar) + field("st-ne", "School name (English)", s.name_en, "text", 'dir="ltr"') +
      field("st-ta", "الوصف بالعربي", s.tagline_ar) + field("st-te", "Tagline (English)", s.tagline_en, "text", 'dir="ltr"') +
      field("st-ca", "اسم الكنيسة بالعربي", s.church_ar) + field("st-ce", "Church name (English)", s.church_en, "text", 'dir="ltr"') +
      '<div class="field"><label>' + esc(pick("لوجو المدرسة", "School logo")) + '</label><div class="logo-up"><div class="logo" id="st-prev" style="width:64px;height:64px">' + (s.logo_url ? '<img alt="" src="' + esc(s.logo_url) + '">' : CROSS) + '</div>' +
      '<label class="btn ghost small" for="st-file">📷 ' + esc(pick("اختيار صورة", "Choose image")) + '</label><input id="st-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>' +
      '<button class="btn ghost small" type="button" id="st-rm">🗑</button></div><input id="st-logo" type="hidden" value="' + esc(s.logo_url || "") + '"></div>' +
      field("st-late", pick("التأخير بعد (دقيقة)", "Late after (minutes)"), s.late_after_minutes == null ? 10 : s.late_after_minutes, "number", 'min="0" inputmode="numeric"') +
      '<label class="chk"><input type="checkbox" id="st-np"' + (s.notify_parent === false ? "" : " checked") + "> " + esc(pick("إشعار ولي الأمر عند الحضور", "Notify parent on check-in")) + "</label>" +
      '<button class="btn" type="button" id="st-save">' + esc(pick("حفظ", "Save")) + "</button></div>" +
      '<div class="card"><h3>' + esc(pick("لينك المدرسة", "School link")) + '</h3><p class="muted" dir="ltr" style="word-break:break-all">' + esc(schoolLink(s.code)) + "</p>" +
      '<div class="pair"><button class="btn ghost" type="button" id="st-copy">🔗 ' + esc(pick("نسخ", "Copy")) + '</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(schoolLink(s.code)) + '">💬 ' + esc(pick("مشاركة", "Share")) + "</a></div></div>");
    function patch(d, done) {
      sb.from("schools").update(d).eq("id", sid()).select().maybeSingle().then(function (r) {
        if (r.error || !r.data) { toast(net()); return; }
        school = r.data; mergeSettings(); applyText(); if (done) done(); toast("✓");
      });
    }
    function saveLogo(url) { patch({ logo_url: url }, function () { $("st-logo").value = url || ""; $("st-prev").innerHTML = url ? '<img alt="" src="' + esc(url) + '">' : CROSS; }); }
    function resize(file) {
      return new Promise(function (ok, bad) {
        var img = new Image(), u = URL.createObjectURL(file);
        img.onload = function () {
          var m = 512, k = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u); c.toBlob(function (bl) { bl ? ok(bl) : bad(); }, "image/png");
        };
        img.onerror = function () { bad(); }; img.src = u;
      });
    }
    b.onchange = function (e) {
      if (e.target.id !== "st-file" || !e.target.files[0]) return;
      var f = e.target.files[0]; e.target.value = ""; toast(pick("جاري الرفع…", "Uploading…"));
      resize(f).then(function (blob) {
        var path = sid() + "/logo-" + Date.now() + ".png";
        return sb.storage.from("assets").upload(path, blob, { contentType: "image/png", upsert: true }).then(function (r) {
          if (r.error) { toast(pick("شغّل ملف 004_schools.sql في Supabase", "Run 004_schools.sql in Supabase")); return; }
          saveLogo(sb.storage.from("assets").getPublicUrl(path).data.publicUrl);
        });
      }).catch(function () { toast(pick("الصورة مش مقبولة", "Image not accepted")); });
    };
    b.onclick = function (e) {
      if (e.target.closest("#st-rm")) { saveLogo(null); return; }
      if (e.target.closest("#st-copy")) { copyText(schoolLink(s.code)); return; }
      if (!e.target.closest("#st-save")) return;
      var logo = $("st-logo").value.trim(); if (logo && !/^https:\/\//i.test(logo)) { toast(pick("رابط اللوجو لازم يبدأ بـ https", "Logo URL must start with https")); return; }
      var name = $("st-na").value.trim(); if (!name) { toast(pick("اكتب اسم المدرسة", "Enter the school name")); return; }
      patch({ name_ar: name, name_en: $("st-ne").value.trim() || name, tagline_ar: $("st-ta").value.trim() || null, tagline_en: $("st-te").value.trim() || null,
        church_ar: $("st-ca").value.trim() || null, church_en: $("st-ce").value.trim() || null, logo_url: logo || null,
        late_after_minutes: Math.max(0, parseInt($("st-late").value, 10) || 0), notify_parent: $("st-np").checked });
    };
  };

  function copyText(txt) {
    var ok = function () { toast(pick("اتنسخ ✓", "Copied ✓")); };
    var fb = function () { var t = document.createElement("textarea"); t.value = txt; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast(txt); } document.body.removeChild(t); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb();
  }

  /* ================= SCHOOLS (platform owner) ================= */
  SCR.schools = function () {
    var list = [], admins = {};
    var b = page(pick("المدارس", "Schools"), '<div class="card" id="sc-list">…</div><button class="btn" type="button" id="sc-add">＋ ' + esc(pick("مدرسة جديدة", "New school")) + "</button>");
    function load() {
      Promise.all([sb.from("schools").select("*").order("created_at"), sb.from("profiles").select("full_name,username,school_id").eq("role", "admin").eq("status", "active")]).then(function (r) {
        if (r[0].error) { $("sc-list").textContent = net(); return; }
        list = r[0].data || []; admins = {}; (r[1].data || []).forEach(function (a) { (admins[a.school_id] = admins[a.school_id] || []).push(a); });
        $("sc-list").innerHTML = list.map(function (x) {
          var ad = (admins[x.id] || []).map(function (a) { return a.full_name; }).join("، ");
          return '<div class="row" data-sc="' + esc(x.id) + '"><div class="t"><b>' + esc(pick(x.name_ar, x.name_en)) + '</b><span class="muted" dir="ltr">?s=' + esc(x.code) + '</span><span class="muted">' + esc(ad ? pick("المدير: ", "Admin: ") + ad : pick("لسه مفيش مدير", "No admin yet")) + '</span></div><span class="pill ' + (x.active ? "ok" : "bad") + '">' + esc(x.active ? pick("شغّالة", "On") : pick("موقوفة", "Off")) + "</span></div>";
        }).join("") || esc(pick("مفيش مدارس.", "No schools."));
      });
    }
    function detail(x) {
      var link = schoolLink(x.code), qr = "";
      try { var q = window.qrcode(0, "M"); q.addData(link); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch (e) {}
      var c = openSheet("<h3>" + esc(pick(x.name_ar, x.name_en)) + '</h3><p class="muted" dir="ltr" style="word-break:break-all">' + esc(link) + "</p>" + (qr ? '<div class="qrbox" style="max-width:150px;margin:0 auto 10px">' + qr + "</div>" : "") +
        '<div class="pair"><button class="btn ghost" type="button" id="sd-copy">🔗 ' + esc(pick("نسخ اللينك", "Copy link")) + '</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(link) + '">💬 ' + esc(pick("مشاركة", "Share")) + "</a></div>" +
        field("sd-admin", pick("تعيين مدير (اسم المستخدم)", "Assign admin (username)"), "", "text", 'dir="ltr" autocapitalize="none" placeholder="username"') +
        '<button class="btn ghost" type="button" id="sd-setadm">' + esc(pick("تعيين كمدير", "Make admin")) + "</button>" +
        '<div class="pair"><button class="btn" type="button" id="sd-enter">' + esc(pick("دخول المدرسة", "Enter school")) + '</button><button class="btn ghost" type="button" id="sd-toggle">' + esc(x.active ? pick("إيقاف المدرسة", "Switch off") : pick("تشغيل المدرسة", "Switch on")) + "</button></div>" +
        '<button class="btn ghost" type="button" data-close>' + esc(pick("إغلاق", "Close")) + "</button>");
      c.onclick = function (e) {
        if (e.target.closest("#sd-copy")) return copyText(link);
        if (e.target.closest("#sd-enter")) { closeSheet(); ctxId = x.id; matYear = null; lsSet("diakon-ctx", x.id); loadSchool(x.id).then(function () { applyText(); renderHome(); show("home"); toast(pick("دخلت: ", "Entered: ") + pick(x.name_ar, x.name_en)); }); return; }
        if (e.target.closest("#sd-toggle")) { sb.from("schools").update({ active: !x.active }).eq("id", x.id).then(function (r) { if (r.error) { toast(net()); return; } closeSheet(); toast("✓"); load(); }); return; }
        if (e.target.closest("#sd-setadm")) {
          var u = $("sd-admin").value.trim().toLowerCase(); if (!u) return;
          sb.from("profiles").update({ role: "admin", status: "active" }).eq("username", u).eq("school_id", x.id).select().then(function (r) {
            if (r.error) { toast(net()); return; }
            if (!r.data || !r.data.length) { toast(pick("مفيش مستخدم بالاسم ده في المدرسة دي. لازم يسجّل من لينك المدرسة الأول.", "No such user in this school. They must join from the school link first.")); return; }
            closeSheet(); toast("✓ " + pick("اتعيّن مدير", "Admin assigned")); load();
          });
        }
      };
    }
    function add() {
      var c = openSheet("<h3>" + esc(pick("مدرسة جديدة", "New school")) + "</h3>" + field("ns-n", "اسم المدرسة بالعربي", "") + field("ns-e", "School name (English)", "", "text", 'dir="ltr"') +
        field("ns-c", pick("كود المدرسة (في اللينك)", "School code (in the link)"), "", "text", 'dir="ltr" autocapitalize="none" placeholder="st-mark-1"') +
        '<p class="muted" style="margin-top:0">' + esc(pick("حروف إنجليزية صغيرة وأرقام وشرطة، من ٢ لـ ٣٠. هيتعمل لها ٣ سنين دراسية جاهزين.", "Lowercase letters, digits, dash; 2 to 30. Three starter years are created.")) + "</p>" +
        '<div class="pair"><button class="btn" type="button" id="ns-ok">' + esc(pick("إنشاء", "Create")) + '</button><button class="btn ghost" type="button" data-close>' + esc(pick("إلغاء", "Cancel")) + "</button></div>");
      c.onclick = function (e) {
        if (!e.target.closest("#ns-ok")) return;
        var n = $("ns-n").value.trim(), code = $("ns-c").value.trim().toLowerCase();
        if (!n) { toast(pick("اكتب اسم المدرسة", "Enter the school name")); return; }
        if (!/^[a-z0-9-]{2,30}$/.test(code)) { toast(pick("الكود حروف إنجليزية صغيرة وأرقام وشرطة (٢ إلى ٣٠)", "Code: lowercase letters, digits, dash (2-30)")); return; }
        sb.rpc("create_school", { p_code: code, p_name_ar: n, p_name_en: $("ns-e").value.trim(), p_with_years: true }).then(function (r) {
          if (r.error) { toast(/duplicate|unique/i.test(r.error.message) ? pick("الكود ده مستخدم", "Code already used") : net()); return; }
          closeSheet(); toast("✓ " + pick("اتعملت المدرسة", "School created")); load();
        });
      };
    }
    b.onclick = function (e) {
      if (e.target.closest("#sc-add")) return add();
      var r = e.target.closest("[data-sc]"); if (!r) return; var x = list.filter(function (y) { return y.id === r.dataset.sc; })[0]; if (x) detail(x);
    };
    load();
  };

  /* ================= PLATFORM SETTINGS (platform owner) ================= */
  SCR.platform = function () {
    var b = page(pick("إعدادات المنصة", "Platform settings"), '<div class="card"><h3>' + esc(pick("بيانات المطوّر (بتظهر في كل المدارس)", "Developer details (shown in every school)")) + "</h3>" +
      field("pf-ph", pick("رقم المطوّر", "Developer phone"), dev.dev_phone, "tel", 'dir="ltr"') + '<button class="btn" type="button" id="pf-save">' + esc(pick("حفظ", "Save")) + "</button></div>");
    b.onclick = function (e) {
      if (!e.target.closest("#pf-save")) return; var v = $("pf-ph").value.trim() || null;
      sb.from("app_settings").update({ dev_phone: v }).eq("id", 1).then(function (r) { if (r.error) { toast(net()); return; } dev.dev_phone = v; mergeSettings(); applyText(); toast("✓"); });
    };
  };

  /* ---------- boot ---------- */
  function boot() {
    show("loading");
    var m = /[?&]s=([A-Za-z0-9-]{2,30})/.exec(location.search);
    schoolCode = m ? m[1].toLowerCase() : lsGet("diakon-school");
    if (m) lsSet("diakon-school", schoolCode);
    school = null; years = []; joinNote = "";
    return loadPublic().then(function () { applyText(); return loadProfile(); }).then(function (pr) {
      if (pr && pr.status === "active") return enter(pr).then(function (ok) { if (!ok) { sb.auth.signOut(); toAuth(enterNote); } });
      if (pr) sb.auth.signOut();
      toAuth();
    }).catch(function () { applyText(); toAuth(); });
  }
  function toAuth(note) {
    var hasSchool = !!school; $("t-join").style.display = hasSchool ? "" : "none"; show("auth"); tab(false);
    if (note) msg(note, false); else if (!hasSchool) msg(joinNote || pick("للانضمام لمدرسة افتح لينك المدرسة اللي أخدته من الإدارة.", "To join a school, open the school link you got from the administration."), false);
  }
  boot();
})();
