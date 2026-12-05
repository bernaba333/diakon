/* Diakon real app, slice 1: login, join request, approval by servants, home, curriculum (read). */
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
      tGrades: "التسميع والدرجات", tPoints: "النقاط والترتيب", tNotif: "الإشعارات", tSupport: "الدعم", soon: "قريبًا", srvPanel: "لوحة الخادم",
      welcome: "أهلًا، ", ranks: ["لم يُرسم بعد", "إبصالتس (مرتل)", "أغنسطس (قارئ)", "إيبودياكون (مساعد شماس)"],
      pendingSent: "طلبك وصل للإدارة وهو قيد المراجعة. هتقدر تدخل أول ما الخادم المسؤول يوافق عليه.",
      pendingLogin: "حسابك لسه قيد المراجعة. هتقدر تدخل بعد موافقة الخادم.", rejected: "طلب الانضمام ده اترفض. كلّم الإدارة.",
      badLogin: "اسم المستخدم أو كلمة السر غلط.", taken: "اسم المستخدم ده مستخدم، اختار غيره.", badUser: "اسم المستخدم لازم حروف إنجليزية صغيرة وأرقام (٣ إلى ٣٠).",
      weak: "كلمة السر لازم ٨ حروف على الأقل.", needName: "اكتب الاسم الكامل واختار السنة.", netErr: "حصلت مشكلة في الاتصال. جرّب تاني.",
      noReq: "مفيش طلبات جديدة.", accept: "قبول", reject: "رفض", accepted: "اتقبل الطالب", rejectedT: "اترفض الطلب", noLessons: "لسه مفيش دروس.",
      reqRec: "مطلوب للتسميع", kinds: ["ملف PDF", "تسجيل صوتي", "فيديو", "نص"], noYear: "لسه ماتحددتش سنتك. كلّم الخادم.", open: "فتح", yearLbl: "السنة: ",
      sending: "جاري الإرسال…", loggedOut: "اتسجّل خروجك." },
    en: { appSub: "Diakon · Deacon", login: "Sign in", join: "Join the school", user: "Username", pass: "Password", enter: "Sign in",
      userHint: "Lowercase English letters and numbers, 3 to 30 characters", fullName: "Full name (4 parts)", gender: "Gender", male: "Male", female: "Female",
      rank: "Church rank", year: "School year", mobile: "Mobile number", parent: "Parent's mobile", sendReq: "Send request",
      createdBy: "Created by", logout: "Sign out", tMat: "Study materials", tReq: "Join requests", tMe: "My info", tAtt: "Attendance",
      tGrades: "Recitation & grades", tPoints: "Points & ranking", tNotif: "Notifications", tSupport: "Support", soon: "Coming soon", srvPanel: "Servant dashboard",
      welcome: "Welcome, ", ranks: ["Not yet ordained", "Ebsaltos (chanter)", "Agnostos (reader)", "Epidiakon (sub-deacon)"],
      pendingSent: "Your request reached the administration and is under review. You can sign in once the servant in charge approves it.",
      pendingLogin: "Your account is still under review. You can sign in after a servant approves it.", rejected: "This join request was rejected. Contact the administration.",
      badLogin: "Wrong username or password.", taken: "That username is taken. Choose another.", badUser: "Username must be lowercase English letters and numbers (3 to 30).",
      weak: "Password must be at least 8 characters.", needName: "Enter your full name and choose a year.", netErr: "Connection problem. Try again.",
      noReq: "No new requests.", accept: "Accept", reject: "Reject", accepted: "Student accepted", rejectedT: "Request rejected", noLessons: "No lessons yet.",
      reqRec: "Due for recitation", kinds: ["PDF file", "Audio", "Video", "Text"], noYear: "Your year isn't set yet. Ask a servant.", open: "Open", yearLbl: "Year: ",
      sending: "Sending…", loggedOut: "Signed out." }
  };
  var lang = "ar"; try { lang = localStorage.getItem("diakon-lang") || "ar"; } catch (e) {}
  var X = function () { return T[lang]; };
  var me = null, years = [], gender = "male", settings = {};
  var CROSS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 2h4v3h3V2h2v5h-5v3h8v4h-8v3h5v5h-2v-3h-3v3h-4v-3H7v3H5v-5h5v-3H2v-4h8V7H5V2h2v3h3z"/></svg>';
  var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pick = function (ar, en) { return lang === "ar" ? ar : (en || ar); };
  var toEmail = function (u) { return u.trim().toLowerCase() + "@diakon.local"; };

  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2200); }
  function show(v) { document.querySelectorAll(".view").forEach(function (s) { s.hidden = s.id !== "v-" + v; }); var el = $("v-" + v); if (el) el.scrollTop = 0; }
  function msg(text, ok) { var m = $("msg"); if (!text) { m.hidden = true; return; } m.textContent = text; m.className = "alert " + (ok ? "ok" : "warn"); m.hidden = false; }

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
    jy.innerHTML = years.map(function (y) { return '<option value="' + esc(y.id) + '">' + esc(pick(y.name_ar, y.name_en)) + "</option>"; }).join(""); if (yi > 0) jy.selectedIndex = yi;
  }

  /* ---------- data ---------- */
  function loadPublic() {
    return Promise.all([
      sb.from("years").select("*").order("position"),
      sb.from("app_settings").select("*").eq("id", 1).maybeSingle()
    ]).then(function (r) {
      if (r[0].data) years = r[0].data;
      if (r[1].data) settings = r[1].data;
    }).catch(function () {});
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
        me = pr; $("l-pass").value = ""; renderHome(); show("home");
      });
    }).catch(function () { msg(t.netErr); }).then(function () { $("login-btn").disabled = false; });
  });

  $("join-form").addEventListener("submit", function (e) {
    e.preventDefault(); var t = X(), name = $("j-name").value.trim(), u = $("j-user").value.trim().toLowerCase(), p = $("j-pass").value, y = $("j-year").value;
    msg("");
    if (!name || !y) { msg(t.needName); return; }
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) { msg(t.badUser); return; }
    if (p.length < 8) { msg(t.weak); return; }
    $("join-btn").disabled = true;
    sb.auth.signUp({ email: toEmail(u), password: p }).then(function (r) {
      if (r.error) { msg(/registered|exists/i.test(r.error.message) ? t.taken : t.netErr); return null; }
      if (!r.data.session) { msg(t.netErr); return null; }   // email confirmation must be OFF in Supabase
      var uid = r.data.user.id;
      return sb.from("profiles").insert({ id: uid, username: u, full_name: name, role: "student", status: "pending", gender: gender,
        church_rank: $("j-rank").value, year_id: y, phone: $("j-phone").value.trim() || null, parent_phone: $("j-parent").value.trim() || null })
        .then(function (ins) {
          if (ins.error) { msg(/duplicate|unique/i.test(ins.error.message) ? t.taken : t.netErr); return sb.auth.signOut(); }
          return sb.auth.signOut().then(function () { tab(false); $("join-form").reset(); msg(t.pendingSent, true); });
        });
    }).catch(function () { msg(t.netErr); }).then(function () { $("join-btn").disabled = false; });
  });

  function logout() { sb.auth.signOut().then(function () { me = null; show("auth"); tab(false); }); }
  $("logout").onclick = logout;
  $("lang-btn").onclick = $("lang-btn2").onclick = function () { lang = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("diakon-lang", lang); } catch (e) {} applyText(); };

  /* ---------- home ---------- */
  var isStaff = function () { return me && (me.role === "servant" || me.role === "admin"); };
  function yname(id) { var y = years.filter(function (x) { return x.id === id; })[0]; return y ? pick(y.name_ar, y.name_en) : ""; }
  function renderHome() {
    var t = X(); if (!me) return;
    $("av").textContent = (me.full_name || "?").charAt(0);
    $("hello-name").textContent = t.welcome + (me.full_name || "").split(" ").slice(0, 2).join(" ");
    $("hello-sub").textContent = isStaff() ? t.srvPanel : (me.year_id ? t.yearLbl + yname(me.year_id) : t.noYear);
    $("bar-sub").textContent = pick(settings.school_name_ar, settings.school_name_en) || "";
    var tiles = [["📚", t.tMat, "mat", true]];
    if (isStaff()) tiles.push(["🙋", t.tReq, "req", true]);
    tiles = tiles.concat([["🧑‍🎓", t.tMe, "", false], ["📅", t.tAtt, "", false], ["🎤", t.tGrades, "", false], ["🏆", t.tPoints, "", false], ["🔔", t.tNotif, "", false], ["🛟", t.tSupport, "", false]]);
    $("tiles").innerHTML = tiles.map(function (x, i) { return '<button class="tile" type="button" data-t="' + i + '"><span class="ic emo">' + x[0] + "</span><span>" + esc(x[1]) + "</span>" + (x[3] ? "" : '<span class="muted">' + esc(t.soon) + "</span>") + "</button>"; }).join("");
    $("tiles").onclick = function (e) {
      var b = e.target.closest("[data-t]"); if (!b) return; var x = tiles[+b.dataset.t];
      if (!x[3]) { toast(t.soon); return; } if (x[2] === "mat") openMat(); if (x[2] === "req") openReq();
    };
  }
  document.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { show(b.dataset.go); }; });

  /* ---------- curriculum (read) ---------- */
  function openMat() {
    var t = X(); show("mat");
    var wrap = $("mat-year-wrap"), sel = $("mat-year");
    if (isStaff()) {
      wrap.hidden = false; var cur = sel.value || (years[0] && years[0].id);
      sel.innerHTML = years.map(function (y) { return '<option value="' + esc(y.id) + '">' + esc(pick(y.name_ar, y.name_en)) + "</option>"; }).join(""); if (cur) sel.value = cur;
      sel.onchange = function () { loadMat(sel.value); }; loadMat(sel.value);
    } else { wrap.hidden = true; if (!me.year_id) { $("mat-list").innerHTML = '<div class="card muted">' + esc(t.noYear) + "</div>"; return; } loadMat(me.year_id); }
  }
  function loadMat(yearId) {
    var t = X(), box = $("mat-list"); box.innerHTML = "…";
    sb.from("subjects").select("*, lessons(*)").eq("year_id", yearId).order("position").then(function (r) {
      if (r.error) { box.innerHTML = '<div class="card muted">' + esc(t.netErr) + "</div>"; return; }
      box.innerHTML = (r.data || []).map(function (s) {
        var ls = (s.lessons || []).sort(function (a, b) { return a.position - b.position; });
        return '<div class="card"><h3><i class="emo">' + esc(s.icon || "📘") + "</i> " + esc(pick(s.name_ar, s.name_en)) + "</h3>" +
          (ls.length ? ls.map(function (l) {
            var k = ["pdf", "audio", "video", "text"].indexOf(l.kind); if (k < 0) k = 0;
            var link = l.url && /^https?:\/\//i.test(l.url) ? ' <a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(t.open) + "</a>" : "";
            return '<div class="row"><div class="t"><b>' + esc(l.title) + '</b><span class="muted">' + esc(t.kinds[k]) + link + "</span></div>" + (l.required_for_recitation ? '<span class="pill g">' + esc(t.reqRec) + "</span>" : "") + "</div>";
          }).join("") : '<p class="muted" style="margin:0">' + esc(t.noLessons) + "</p>") + "</div>";
      }).join("");
    });
  }

  /* ---------- join requests (servants) ---------- */
  function openReq() { show("req"); loadReq(); }
  function loadReq() {
    var t = X(), box = $("req-list"); box.innerHTML = "…";
    sb.from("profiles").select("*").eq("status", "pending").order("created_at").then(function (r) {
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

  /* ---------- boot ---------- */
  show("loading");
  loadPublic().then(function () { applyText(); return loadProfile(); }).then(function (pr) {
    if (pr && pr.status === "active") { me = pr; renderHome(); show("home"); } else { if (pr) sb.auth.signOut(); show("auth"); }
  }).catch(function () { applyText(); show("auth"); });
})();
