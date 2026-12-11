/* =========================================================
   CONCEPTO INK: ADMIN DASHBOARD
   One page. Every section of the website can be changed here.
========================================================= */
(function () {
    "use strict";

    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function h(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
    function digits(v) { var d = String(v || "").replace(/\D/g, ""); if (d.charAt(0) === "0") d = "27" + d.slice(1); return d; }
    function fmtDate(d) { try { return new Date(d).toLocaleString("en-ZA", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return d; } }
    function money(n) { return "R" + Number(n || 0).toLocaleString("en-ZA", { maximumFractionDigits: 2 }); }

    var sb, cfg, state = { svcPage: "tattoo", faqPage: "home", galCat: "all", bkFilter: "paid", textPage: "home", legalPage: "refund" };
    var manifestPromise;

    /* ---------- feedback ---------- */
    var toastTimer;
    function toast(msg, isErr) {
        var t = $("#toast"); t.textContent = msg; t.className = "toast show" + (isErr ? " err" : "");
        clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = "toast" + (isErr ? " err" : ""); }, isErr ? 6000 : 2800);
    }
    function fail(e) {
        console.error(e);
        var m = (e && e.message) || String(e);
        if (/permission denied|row-level security/i.test(m)) m += ". Run supabase/2-security-and-permissions.sql, and check your email is in ci_admins.";
        toast(m, true);
    }

    /* ---------- modal ---------- */
    function openModal(title, content) {
        var root = h('<div class="modal"><div class="modal-box"><button class="modal-x" type="button" aria-label="Close">&times;</button><h3></h3></div></div>');
        $("h3", root).textContent = title; $(".modal-box", root).appendChild(content);
        function close() { root.remove(); }
        $(".modal-x", root).onclick = close;
        root.addEventListener("mousedown", function (e) { if (e.target === root) close(); });
        document.body.appendChild(root);
        return { close: close, root: root };
    }
    function confirmDlg(text, okLabel) {
        return new Promise(function (resolve) {
            var box = h('<div><p style="margin-bottom:20px"></p><div class="modal-foot"><button class="btn" type="button">Cancel</button><button class="btn btn-danger" type="button"></button></div></div>');
            $("p", box).textContent = text; var btns = $$("button", box); btns[1].textContent = okLabel || "Delete";
            var m = openModal("Are you sure?", box);
            btns[0].onclick = function () { m.close(); resolve(false); };
            btns[1].onclick = function () { m.close(); resolve(true); };
        });
    }

    /* ---------- images ---------- */
    function loadImg(file) {
        return new Promise(function (res, rej) {
            var u = URL.createObjectURL(file), i = new Image();
            i.onload = function () { URL.revokeObjectURL(u); res(i); }; i.onerror = rej; i.src = u;
        });
    }
    async function uploadImage(file, folder) {
        var blob = file, ext = (file.name.split(".").pop() || "jpg").toLowerCase();
        if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
            var img = await loadImg(file), s = Math.min(1, 2000 / Math.max(img.width, img.height));
            if (s < 1 || file.size > 1.8 * 1024 * 1024) {
                var c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
                c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
                var png = file.type === "image/png" && file.size < 4 * 1024 * 1024;
                blob = await new Promise(function (r) { c.toBlob(r, png ? "image/png" : "image/jpeg", 0.86); }); ext = png ? "png" : "jpg";
            }
        }
        var path = folder + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
        var up = await sb.storage.from("ci-images").upload(path, blob, { contentType: blob.type || file.type, cacheControl: "31536000" });
        if (up.error) throw up.error;
        return sb.storage.from("ci-images").getPublicUrl(path).data.publicUrl;
    }
    function imageField(name, value, folder) {
        var w = h('<div class="imgfield"><img class="pv" alt=""><div class="ctl"><input type="text" placeholder="Image address"><label class="btn btn-sm" style="margin:0;cursor:pointer"><i class="fa-solid fa-upload"></i> Upload photo<input type="file" accept="image/*" hidden></label></div></div>');
        var inp = $('input[type=text]', w), pv = $(".pv", w), file = $('input[type=file]', w);
        inp.name = name; inp.value = value || ""; pv.src = value || "";
        inp.addEventListener("input", function () { pv.src = inp.value; });
        file.addEventListener("change", async function () {
            var f = file.files[0]; if (!f) return;
            try { toast("Uploading photo…"); inp.value = await uploadImage(f, folder || "site"); pv.src = inp.value; inp.dispatchEvent(new Event("input", { bubbles: true })); toast("Photo uploaded"); }
            catch (e) { fail(e); }
            file.value = "";
        });
        w.getValue = function () { return inp.value.trim(); }; w.setValue = function (v) { inp.value = v; pv.src = v; };
        return w;
    }

    /* ---------- generic form dialog ---------- */
    function formDialog(o) {
        var form = h("<form></form>");
        o.fields.forEach(function (f) {
            var v = o.values && o.values[f.k] != null ? o.values[f.k] : (f.def != null ? f.def : "");
            var wrap;
            if (f.type === "checkbox") {
                wrap = h('<label class="switch" style="margin-bottom:16px"><input type="checkbox"> <span></span></label>');
                $("input", wrap).name = f.k; $("input", wrap).checked = !!v; $("span", wrap).textContent = f.label;
            } else if (f.type === "image") {
                wrap = h("<label></label>"); wrap.append(document.createTextNode(f.label));
                var imf = imageField(f.k, v, f.folder); wrap.appendChild(imf); wrap.dataset.image = "1";
            } else {
                wrap = h("<label></label>"); wrap.append(document.createTextNode(f.label));
                var inp;
                if (f.type === "textarea") { inp = document.createElement("textarea"); inp.rows = f.rows || 3; }
                else if (f.type === "select") { inp = document.createElement("select"); f.options.forEach(function (op) { var e = document.createElement("option"); e.value = op[0]; e.textContent = op[1]; inp.appendChild(e); }); }
                else { inp = document.createElement("input"); inp.type = f.type === "number" ? "number" : "text"; if (f.step) inp.step = f.step; if (f.type === "icon") inp.setAttribute("list", "faIcons"); }
                inp.name = f.k; inp.value = v; if (f.required) inp.required = true;
                wrap.appendChild(inp);
                if (f.type === "icon") {
                    var pv = h('<span class="iconpv"><i class="fa-solid"></i></span>'); wrap.appendChild(pv);
                    var upd = function () { $("i", pv).className = "fa-solid " + (inp.value.trim() || "fa-star"); }; inp.addEventListener("input", upd); upd();
                }
                if (f.hint) { var s = document.createElement("span"); s.className = "hint"; s.textContent = f.hint; wrap.appendChild(s); }
            }
            form.appendChild(wrap);
        });
        var foot = h('<div class="modal-foot"><button class="btn" type="button">Cancel</button><button class="btn btn-solid" type="submit"></button></div>');
        $('[type=submit]', foot).textContent = o.saveLabel || "Save"; form.appendChild(foot);
        var m = openModal(o.title, form);
        $("button", foot).onclick = m.close;
        form.addEventListener("submit", async function (e) {
            e.preventDefault();
            var vals = {};
            o.fields.forEach(function (f) {
                var el = form.elements[f.k];
                if (f.type === "checkbox") vals[f.k] = el.checked;
                else if (f.type === "number") vals[f.k] = el.value === "" ? null : Number(el.value);
                else vals[f.k] = el.value.trim();
            });
            var btn = $('[type=submit]', foot); btn.disabled = true;
            try { await o.onSave(vals); m.close(); } catch (err) { fail(err); btn.disabled = false; }
        });
        return m;
    }

    /* ---------- reusable list manager ---------- */
    async function listManager(host, o) {
        host.innerHTML = '<p class="muted">Loading…</p>';
        var q = sb.from(o.table).select("*"); if (o.filter) q = o.filter(q);
        var res = await q.order("sort_order", { ascending: true }).order("created_at", { ascending: true });
        if (res.error) { host.innerHTML = ""; return fail(res.error); }
        var rows = res.data || [];
        host.innerHTML = "";
        var bar = h('<div class="bar"><span class="grow muted"></span><button class="btn btn-solid" type="button"><i class="fa-solid fa-plus"></i> </button></div>');
        $(".muted", bar).textContent = rows.length + " item" + (rows.length === 1 ? "" : "s") + (o.note ? " · " + o.note : "");
        $("button", bar).append(document.createTextNode(o.addLabel || "Add new"));
        host.appendChild(bar);
        var list = h('<div class="rows"></div>'); host.appendChild(list);
        if (!rows.length) list.appendChild(h('<div class="empty">Nothing here yet. Use the gold button to add the first one.</div>'));

        function reload() { return listManager(host, o); }
        async function move(i, dir) {
            var j = i + dir; if (j < 0 || j >= rows.length) return;
            var a = rows.slice(); var t = a[i]; a[i] = a[j]; a[j] = t;
            try {
                await Promise.all(a.map(function (r, n) { return r.sort_order === n + 1 ? null : sb.from(o.table).update({ sort_order: n + 1 }).eq("id", r.id).then(function (x) { if (x.error) throw x.error; }); }));
                reload();
            } catch (e) { fail(e); }
        }
        rows.forEach(function (r, i) {
            var row = h('<div class="row"></div>'); if (r.active === false) row.classList.add("off");
            if (o.rowThumb) row.appendChild(h('<img class="thumb" alt="" src="' + esc(o.rowThumb(r)) + '">'));
            if (o.rowIcon) row.appendChild(h('<div class="ico"><i class="fa-solid ' + esc(o.rowIcon(r) || "fa-star") + '"></i></div>'));
            var main = h('<div class="main"><div class="t"></div><div class="s"></div></div>');
            $(".t", main).textContent = o.rowTitle(r); $(".s", main).textContent = o.rowSub ? o.rowSub(r) : "";
            row.appendChild(main);
            var acts = h('<div class="acts"></div>');
            if (r.active === false) acts.appendChild(h('<span class="pill">Hidden</span>'));
            (o.extras ? o.extras(r, reload) : []).forEach(function (b) { acts.appendChild(b); });
            var up = h('<button class="icon-btn" type="button" title="Move up"><i class="fa-solid fa-arrow-up"></i></button>'); up.disabled = i === 0; up.onclick = function () { move(i, -1); };
            var dn = h('<button class="icon-btn" type="button" title="Move down"><i class="fa-solid fa-arrow-down"></i></button>'); dn.disabled = i === rows.length - 1; dn.onclick = function () { move(i, 1); };
            var vis = h('<button class="icon-btn" type="button" title="Show / hide on website"><i class="fa-solid ' + (r.active === false ? "fa-eye-slash" : "fa-eye") + '"></i></button>');
            vis.onclick = async function () { var x = await sb.from(o.table).update({ active: r.active === false }).eq("id", r.id); if (x.error) return fail(x.error); reload(); };
            var ed = h('<button class="icon-btn" type="button" title="Edit"><i class="fa-solid fa-pen"></i></button>');
            ed.onclick = function () {
                formDialog({ title: "Edit", fields: o.fields, values: r, onSave: async function (vals) {
                    var x = await sb.from(o.table).update(vals).eq("id", r.id); if (x.error) throw x.error; toast("Saved"); reload(); if (o.onChange) o.onChange();
                } });
            };
            var del = h('<button class="icon-btn" type="button" title="Delete"><i class="fa-solid fa-trash"></i></button>');
            del.onclick = async function () {
                if (!(await confirmDlg("Delete \u201C" + o.rowTitle(r) + "\u201D? This cannot be undone. (Use the eye button instead to just hide it.)"))) return;
                var x = await sb.from(o.table).delete().eq("id", r.id); if (x.error) return fail(x.error); toast("Deleted"); reload(); if (o.onChange) o.onChange();
            };
            [up, dn, vis, ed, del].forEach(function (b) { acts.appendChild(b); });
            row.appendChild(acts); list.appendChild(row);
        });
        $(".btn-solid", bar).onclick = function () {
            var max = rows.reduce(function (m, r) { return Math.max(m, r.sort_order || 0); }, 0);
            formDialog({ title: o.addLabel || "Add new", fields: o.fields, values: Object.assign({ active: true }, o.defaults ? o.defaults() : {}), onSave: async function (vals) {
                var row = Object.assign({}, o.extra ? o.extra() : {}, vals, { sort_order: max + 1 });
                var x = await sb.from(o.table).insert(row); if (x.error) throw x.error; toast("Added"); reload(); if (o.onChange) o.onChange();
            } });
        };
    }

    function tabsBar(host, items, current, onPick) {
        var t = h('<div class="tabs"></div>');
        items.forEach(function (it) {
            var b = h('<button type="button"></button>'); b.textContent = it[1]; if (it[0] === current) b.classList.add("active");
            b.onclick = function () { onPick(it[0]); }; t.appendChild(b);
        });
        host.appendChild(t);
    }

    /* =====================================================
       VIEWS
    ===================================================== */
    async function viewDashboard(host) {
        var q = function (t, f) { var r = sb.from(t).select("id", { count: "exact", head: true }); return f ? f(r) : r; };
        var res = await Promise.all([
            q("ci_bookings", function (r) { return r.eq("status", "paid").eq("handled", false); }),
            q("ci_bookings", function (r) { return r.eq("status", "pending"); }),
            sb.from("ci_bookings").select("fee").eq("status", "paid"),
            q("ci_services"), q("ci_gallery"), q("ci_faqs"),
            sb.from("ci_bookings").select("*").order("created_at", { ascending: false }).limit(5)
        ]);
        var revenue = (res[2].data || []).reduce(function (s, r) { return s + Number(r.fee || 0); }, 0);
        host.innerHTML = '<div class="stats">' +
            '<div class="stat"><b>' + (res[0].count || 0) + '</b><span>New paid bookings</span></div>' +
            '<div class="stat"><b>' + (res[1].count || 0) + '</b><span>Unpaid / pending</span></div>' +
            '<div class="stat"><b>' + money(revenue) + '</b><span>Booking fees received</span></div>' +
            '<div class="stat"><b>' + (res[3].count || 0) + '</b><span>Prices &amp; services</span></div>' +
            '<div class="stat"><b>' + (res[4].count || 0) + '</b><span>Gallery photos</span></div></div>' +
            '<div class="card"><h3>What would you like to change?</h3><p class="muted" style="margin-bottom:14px">Everything on the website can be edited here. Changes show on the website straight away.</p><div class="quick" id="quick"></div></div>' +
            '<div class="card"><h3>Latest bookings</h3><div id="recent" style="margin-top:12px"></div></div>';
        [["services", "fa-tags", "Change prices"], ["gallery", "fa-images", "Add photos"], ["text", "fa-pen-to-square", "Edit page text"], ["settings", "fa-gear", "Phone, address & hours"], ["bookings", "fa-calendar-check", "See bookings"]].forEach(function (x) {
            var b = h('<button class="btn" type="button"><i class="fa-solid ' + x[1] + '"></i> ' + x[2] + "</button>"); b.onclick = function () { go(x[0]); }; $("#quick").appendChild(b);
        });
        var rec = $("#recent"), rows = res[6].data || [];
        rec.innerHTML = rows.length ? "" : '<p class="muted">No bookings yet.</p>';
        rows.forEach(function (b) {
            rec.appendChild(h('<div class="row" style="margin-bottom:8px"><div class="main"><div class="t">' + esc(b.first_name + " " + b.last_name) + ' <span class="pill ' + esc(b.status) + '">' + esc(b.status) + '</span></div><div class="s">' + esc(b.service || "") + " · " + esc(fmtDate(b.created_at)) + "</div></div></div>"));
        });
    }

    async function viewBookings(host) {
        var bar = h('<div class="bar"><select id="bkF"><option value="paid">Paid bookings</option><option value="pending">Unpaid / pending</option><option value="all">Everything</option><option value="problem">Failed / cancelled</option></select><input type="search" id="bkQ" placeholder="Search name, service, phone…" class="grow"><button class="btn btn-sm" id="bkR" type="button"><i class="fa-solid fa-rotate"></i> Refresh</button></div>');
        host.appendChild(bar); var list = h("<div></div>"); host.appendChild(list);
        $("#bkF").value = state.bkFilter;
        var all = [];
        async function load() {
            var q = sb.from("ci_bookings").select("*").order("created_at", { ascending: false }).limit(300);
            var f = $("#bkF").value; state.bkFilter = f;
            if (f === "paid") q = q.eq("status", "paid"); else if (f === "pending") q = q.eq("status", "pending"); else if (f === "problem") q = q.in("status", ["failed", "cancelled"]);
            var r = await q; if (r.error) return fail(r.error); all = r.data || []; draw();
        }
        function draw() {
            var term = ($("#bkQ").value || "").toLowerCase();
            var rows = all.filter(function (b) { return !term || (b.first_name + " " + b.last_name + " " + (b.service || "") + " " + (b.phone || "") + " " + (b.email || "")).toLowerCase().indexOf(term) > -1; });
            list.innerHTML = rows.length ? "" : '<div class="empty">No bookings here.</div>';
            rows.forEach(function (b) {
                var wa = "https://wa.me/" + digits(b.phone) + "?text=" + encodeURIComponent("Hi " + b.first_name + ", this is Concepto Ink about your booking for " + (b.service || "your appointment") + ".");
                var card = h('<div class="bk' + (b.status === "paid" && !b.handled ? " new" : "") + '"><div class="bk-head"><b></b><span><span class="pill ' + esc(b.status) + '">' + esc(b.status) + '</span> <span class="muted">' + esc(fmtDate(b.created_at)) + '</span></span></div>' +
                    '<dl><dt>Service</dt><dd class="sv"></dd><dt>Notes</dt><dd class="nt"></dd><dt>Phone</dt><dd><a class="ph" target="_blank" rel="noopener"></a></dd><dt>Email</dt><dd><a class="em"></a></dd><dt>Booking fee</dt><dd>' + money(b.fee) + '</dd></dl>' +
                    '<label style="margin-bottom:10px">Your private note<textarea placeholder="e.g. Booked Saturday 2pm"></textarea></label>' +
                    '<div class="bk-foot"><label class="switch"><input type="checkbox" class="hd"> Dealt with</label><span><a class="btn btn-sm" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WhatsApp client</a> <button class="btn btn-sm btn-danger del" type="button"><i class="fa-solid fa-trash"></i></button></span></div></div>');
                $("b", card).textContent = b.first_name + " " + b.last_name; $(".sv", card).textContent = b.service || "-"; $(".nt", card).textContent = b.notes || "-";
                var ph = $(".ph", card); ph.textContent = b.phone || "-"; if (b.phone) ph.href = "tel:" + b.phone;
                var em = $(".em", card); em.textContent = b.email; em.href = "mailto:" + b.email;
                $(".bk-foot a.btn", card).href = wa;
                var note = $("textarea", card); note.value = b.admin_note || "";
                note.onblur = async function () { if ((b.admin_note || "") === note.value) return; var x = await sb.from("ci_bookings").update({ admin_note: note.value }).eq("id", b.id); if (x.error) return fail(x.error); b.admin_note = note.value; toast("Note saved"); };
                var hd = $(".hd", card); hd.checked = !!b.handled;
                hd.onchange = async function () { var x = await sb.from("ci_bookings").update({ handled: hd.checked }).eq("id", b.id); if (x.error) return fail(x.error); b.handled = hd.checked; card.classList.toggle("new", b.status === "paid" && !b.handled); refreshBadge(); };
                $(".del", card).onclick = async function () { if (!(await confirmDlg("Delete this booking record?"))) return; var x = await sb.from("ci_bookings").delete().eq("id", b.id); if (x.error) return fail(x.error); load(); refreshBadge(); };
                list.appendChild(card);
            });
        }
        $("#bkF").onchange = load; $("#bkQ").oninput = draw; $("#bkR").onclick = load; await load();
    }

    async function viewServices(host) {
        tabsBar(host, [["tattoo", "Tattoos"], ["piercing", "Piercings"], ["beauty", "Beauty"]], state.svcPage, function (p) { state.svcPage = p; go("services"); });
        host.appendChild(h('<p class="muted" style="margin-bottom:16px">These are the price cards on the ' + (state.svcPage === "tattoo" ? "Tattoos" : state.svcPage === "piercing" ? "Piercings" : "Beauty") + ' page. Open a category to change its prices, add new services or remove old ones.</p>'));
        var box = h("<div></div>"); host.appendChild(box);
        var counts = {};
        var c = await sb.from("ci_services").select("group_id"); (c.data || []).forEach(function (r) { counts[r.group_id] = (counts[r.group_id] || 0) + 1; });
        listManager(box, {
            table: "ci_service_groups", filter: function (q) { return q.eq("page", state.svcPage); }, addLabel: "Add category",
            extra: function () { return { page: state.svcPage }; },
            defaults: function () { return { icon: "fa-star", layout: state.svcPage === "piercing" ? "chips" : "rows" }; },
            rowTitle: function (r) { return r.title; }, rowSub: function (r) { return (counts[r.id] || 0) + " services · " + (r.blurb || ""); }, rowIcon: function (r) { return r.icon; },
            fields: [
                { k: "title", label: "Card title", required: true, hint: "Shown on the card, e.g. Tattoos" },
                { k: "icon", label: "Icon", type: "icon", hint: "Pick from the list or type any Font Awesome name, e.g. fa-gem" },
                { k: "blurb", label: "Short description on the card", type: "textarea", rows: 2 },
                { k: "from_text", label: "\u201CFrom\u201D price on the card", hint: "Leave empty and the lowest price is worked out automatically." },
                { k: "modal_eyebrow", label: "Small heading in the price window", hint: "e.g. PRICED BY SIZE" },
                { k: "modal_title", label: "Window title", hint: "e.g. Tattoo" },
                { k: "modal_accent", label: "Window title (gold part)", hint: "e.g. Price List" },
                { k: "modal_intro", label: "Window introduction", type: "textarea", rows: 3 },
                { k: "layout", label: "Price list style", type: "select", options: [["rows", "Rows: name, description, price and Book button"], ["chips", "Compact: name and price only (good for piercings)"]] },
                { k: "active", label: "Show on website", type: "checkbox" }
            ],
            extras: function (r) {
                var b = h('<button class="btn btn-sm" type="button"><i class="fa-solid fa-list"></i> Prices</button>');
                b.onclick = function () { viewItems(host, r); }; return [b];
            }
        });
    }

    async function viewItems(host, group) {
        host.innerHTML = "";
        var back = h('<button class="btn btn-sm" type="button" style="margin-bottom:16px"><i class="fa-solid fa-arrow-left"></i> Back to categories</button>');
        back.onclick = function () { go("services"); }; host.appendChild(back);
        host.appendChild(h('<div class="card"><h3></h3><p class="muted">Prices and services inside this category. Type prices exactly as they should appear, e.g. R350\u2013R450 or From R2,500.</p></div>'));
        $(".card h3", host).textContent = group.title;
        var box = h("<div></div>"); host.appendChild(box);
        listManager(box, {
            table: "ci_services", filter: function (q) { return q.eq("group_id", group.id); }, addLabel: "Add service",
            extra: function () { return { group_id: group.id }; },
            rowTitle: function (r) { return r.name; }, rowSub: function (r) { return r.price_text + (r.unit_text ? " (" + r.unit_text + ")" : "") + (r.description ? " · " + r.description : ""); },
            fields: [
                { k: "name", label: "Service name", required: true },
                { k: "price_text", label: "Price", required: true, hint: "e.g. R350\u2013R450, R1,200 or Custom Quote" },
                { k: "description", label: "Description (optional)", type: "textarea", rows: 2, hint: "Not shown in the compact list style." },
                { k: "unit_text", label: "Small text under the price (optional)", hint: "e.g. once-off, / hour, quoted" },
                { k: "booking_label", label: "Text sent to the booking form (optional)", hint: "Leave empty to use \u201CName \u2014 Price\u201D automatically." },
                { k: "active", label: "Show on website", type: "checkbox" }
            ]
        });
    }

    function viewFaqs(host) {
        tabsBar(host, [["home", "Home"], ["tattoo", "Tattoos page"], ["piercing", "Piercings page"], ["beauty", "Beauty page"]], state.faqPage, function (p) { state.faqPage = p; go("faqs"); });
        var box = h("<div></div>"); host.appendChild(box);
        listManager(box, {
            table: "ci_faqs", filter: function (q) { return q.eq("page", state.faqPage); }, addLabel: "Add question",
            extra: function () { return { page: state.faqPage }; },
            rowTitle: function (r) { return r.question; }, rowSub: function (r) { return String(r.answer).replace(/<[^>]+>/g, "").slice(0, 110); },
            fields: [
                { k: "question", label: "Question", required: true },
                { k: "answer", label: "Answer", type: "textarea", rows: 6, required: true, hint: "Plain text is fine. Press Enter twice for a new paragraph. You can also use simple HTML such as <a href=\"booking.html\">link</a>." },
                { k: "active", label: "Show on website", type: "checkbox" }
            ]
        });
    }

    function viewAftercare(host) {
        host.appendChild(h('<p class="muted" style="margin-bottom:16px">The numbered care cards on the Tattoos page. Numbers are added automatically in the order shown here.</p>'));
        var box = h("<div></div>"); host.appendChild(box);
        listManager(box, {
            table: "ci_aftercare", addLabel: "Add care step", defaults: function () { return { icon: "fa-star" }; },
            rowTitle: function (r) { return r.title; }, rowSub: function (r) { return r.text; }, rowIcon: function (r) { return r.icon; },
            fields: [
                { k: "title", label: "Title", required: true }, { k: "icon", label: "Icon", type: "icon", hint: "Pick from the list or type any Font Awesome name" },
                { k: "text", label: "Text", type: "textarea", rows: 4, required: true }, { k: "active", label: "Show on website", type: "checkbox" }
            ]
        });
    }

    async function viewGallery(host) {
        var cats = [["all", "All"], ["tattoo", "Tattoos"], ["piercing", "Piercings"], ["beauty", "Beauty"]];
        tabsBar(host, cats, state.galCat, function (p) { state.galCat = p; go("gallery"); });
        var bar = h('<div class="bar"><span class="grow muted">These photos appear on the Gallery page (filters: Tattoos, Piercings, Beauty).</span><button class="btn btn-solid" type="button"><i class="fa-solid fa-plus"></i> Add photos</button></div>');
        host.appendChild(bar); var grid = h('<div class="gal"></div>'); host.appendChild(grid);
        var q = sb.from("ci_gallery").select("*"); if (state.galCat !== "all") q = q.eq("category", state.galCat);
        var res = await q.order("sort_order", { ascending: true }).order("created_at", { ascending: true }); if (res.error) return fail(res.error);
        var rows = res.data || [];
        if (!rows.length) grid.replaceWith(h('<div class="empty">No photos here yet.</div>'));
        async function reload() { go("gallery"); }
        async function move(i, d) {
            var j = i + d; if (j < 0 || j >= rows.length) return; var a = rows.slice(), t = a[i]; a[i] = a[j]; a[j] = t;
            // keep the sort numbers of the displayed photos, just swapped
            var orders = rows.map(function (r) { return r.sort_order; }).sort(function (x, y) { return x - y; });
            if (new Set(orders).size !== orders.length) orders = orders.map(function (_, n) { return n + 1; });
            try { await Promise.all(a.map(function (r, n) { return sb.from("ci_gallery").update({ sort_order: orders[n] }).eq("id", r.id).then(function (x) { if (x.error) throw x.error; }); })); reload(); } catch (e) { fail(e); }
        }
        rows.forEach(function (r, i) {
            var g = h('<div class="g' + (r.active ? "" : " off") + '"><img alt="" src="' + esc(r.url) + '"><div class="gi"><b></b><span class="muted"></span></div><div class="ga"></div></div>');
            $("b", g).textContent = r.caption || "(no caption)"; $(".muted", g).textContent = r.category;
            var ga = $(".ga", g);
            var mk = function (ic, title, fn, dis) { var b = h('<button class="icon-btn" type="button" title="' + title + '"><i class="fa-solid ' + ic + '"></i></button>'); b.onclick = fn; b.disabled = !!dis; ga.appendChild(b); };
            mk("fa-arrow-left", "Move earlier", function () { move(i, -1); }, i === 0);
            mk("fa-arrow-right", "Move later", function () { move(i, 1); }, i === rows.length - 1);
            mk(r.active ? "fa-eye" : "fa-eye-slash", "Show / hide", async function () { var x = await sb.from("ci_gallery").update({ active: !r.active }).eq("id", r.id); if (x.error) return fail(x.error); reload(); });
            mk("fa-pen", "Edit", function () {
                formDialog({ title: "Edit photo", values: r, fields: [
                    { k: "url", label: "Photo", type: "image", folder: "gallery" }, { k: "caption", label: "Caption (shown on hover)" },
                    { k: "alt", label: "Description for Google & screen readers", hint: "e.g. Concepto Ink tattoo \u2014 Fine Line Work" },
                    { k: "category", label: "Category", type: "select", options: [["tattoo", "Tattoo"], ["piercing", "Piercing"], ["beauty", "Beauty"]] },
                    { k: "active", label: "Show on website", type: "checkbox" }], onSave: async function (v) {
                    var x = await sb.from("ci_gallery").update(v).eq("id", r.id); if (x.error) throw x.error; toast("Saved"); reload(); } });
            });
            mk("fa-trash", "Delete", async function () { if (!(await confirmDlg("Delete this photo from the gallery?"))) return; var x = await sb.from("ci_gallery").delete().eq("id", r.id); if (x.error) return fail(x.error); reload(); });
            grid.appendChild(g);
        });
        $(".btn-solid", bar).onclick = function () {
            var box = h('<form><label>Category<select name="cat"><option value="tattoo">Tattoo</option><option value="piercing">Piercing</option><option value="beauty">Beauty</option></select></label><label>Choose photos (you can pick many)<input type="file" name="f" accept="image/*" multiple></label><p class="hint" id="upMsg"></p><div class="modal-foot"><button class="btn" type="button">Cancel</button><button class="btn btn-solid" type="submit">Upload</button></div></form>');
            if (state.galCat !== "all") box.elements.cat.value = state.galCat;
            var m = openModal("Add photos", box); $("button", box).onclick = m.close;
            box.onsubmit = async function (e) {
                e.preventDefault(); var files = Array.prototype.slice.call(box.elements.f.files); if (!files.length) return toast("Choose at least one photo", true);
                var max = (await sb.from("ci_gallery").select("sort_order").order("sort_order", { ascending: false }).limit(1)).data; var n = (max && max[0] ? max[0].sort_order : 0);
                try {
                    for (var k = 0; k < files.length; k++) {
                        $("#upMsg").textContent = "Uploading " + (k + 1) + " of " + files.length + "…";
                        var url = await uploadImage(files[k], "gallery");
                        var x = await sb.from("ci_gallery").insert({ url: url, category: box.elements.cat.value, sort_order: ++n }); if (x.error) throw x.error;
                    }
                    m.close(); toast(files.length + " photo" + (files.length > 1 ? "s" : "") + " added. Tap the pencil to add a caption."); reload();
                } catch (err) { fail(err); }
            };
        };
    }

    /* ---------- page text, photos and Google titles ---------- */
    function getManifest() { if (!manifestPromise) manifestPromise = fetch("cms-manifest.json").then(function (r) { if (!r.ok) throw new Error("cms-manifest.json not found"); return r.json(); }); return manifestPromise; }

    async function viewText(host) {
        var mf, res;
        try { mf = await getManifest(); res = await sb.from("ci_content").select("*"); if (res.error) throw res.error; } catch (e) { return fail(e); }
        var over = {}; (res.data || []).forEach(function (r) { over[r.key] = r.value; });
        var page = state.textPage; if (!mf.pages[page]) page = "home";
        var dirty = {}, inputs = {};

        var bar = h('<div class="bar"><select id="tpPage"></select><select id="tpKind"><option value="all">Everything</option><option value="text">Text only</option><option value="media">Photos only</option><option value="seo">Google titles only</option></select><input type="search" id="tpQ" class="grow" placeholder="Search this page…"></div>');
        Object.keys(mf.pages).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = mf.pages[k]; bar.querySelector("#tpPage").appendChild(o); });
        $("#tpPage", bar).value = page; host.appendChild(bar);
        host.appendChild(h('<p class="muted" style="margin-bottom:14px">Change any text or photo below, then press <b>Save changes</b>. Words shown inside <code>&lt;span&gt;&lt;/span&gt;</code> are the gold-coloured words, so keep the tags around them. Price lists, FAQs and the gallery are in their own sections on the left.</p>'));
        var list = h("<div></div>"); host.appendChild(list);
        var sbar = h('<div class="savebar" hidden><span></span><button class="btn" type="button" id="tpDiscard">Discard</button><button class="btn btn-solid" type="button" id="tpSave">Save changes</button></div>');
        document.body.appendChild(sbar); host.addEventListener("ci-leave", function () { sbar.remove(); });

        function cur(e) { return Object.prototype.hasOwnProperty.call(over, e.key) ? over[e.key] : e.default; }
        function updateBar() { var n = Object.keys(dirty).length; sbar.hidden = !n; $("span", sbar).textContent = n + " unsaved change" + (n === 1 ? "" : "s"); }

        function draw() {
            list.innerHTML = ""; inputs = {};
            var kind = $("#tpKind", bar).value, term = ($("#tpQ", bar).value || "").toLowerCase(), last = null, shown = 0;
            mf.entries.filter(function (e) { return e.page === $("#tpPage", bar).value && e.kind !== "block"; }).forEach(function (e) {
                var isMedia = e.kind === "image" || e.kind === "bg";
                if (kind === "text" && (isMedia || e.kind === "seo")) return; if (kind === "media" && !isMedia) return; if (kind === "seo" && e.kind !== "seo") return;
                if (term && (e.label + " " + cur(e)).toLowerCase().indexOf(term) < 0) return;
                if (e.group !== last) { list.appendChild(h('<div class="group-title"></div>')); list.lastChild.textContent = e.group; last = e.group; }
                var val = dirty[e.key] != null ? dirty[e.key] : cur(e);
                var f = h('<div class="field"><div class="fl"><span></span><span></span></div></div>'); $("span", f).textContent = e.label;
                var tag = $(".fl span:last-child", f);
                function mark() { var edited = dirty[e.key] != null ? dirty[e.key] !== e.default : Object.prototype.hasOwnProperty.call(over, e.key) && over[e.key] !== e.default; tag.innerHTML = edited ? '<span class="pill edited">changed</span>' : ""; f.classList.toggle("dirty", dirty[e.key] != null); }
                var ctl;
                if (isMedia) { ctl = imageField(e.key, val, "site"); ctl.addEventListener("input", function () { dirty[e.key] = ctl.getValue(); updateBar(); mark(); }); }
                else {
                    var long = e.kind === "html" || e.kind === "seo" && e.key.indexOf("description") > -1 || String(val).length > 80;
                    ctl = document.createElement(long ? "textarea" : "input"); if (long) ctl.rows = Math.min(7, Math.max(2, Math.ceil(String(val).length / 70))); else ctl.type = "text"; ctl.value = val;
                    ctl.addEventListener("input", function () { dirty[e.key] = ctl.value; updateBar(); mark(); });
                }
                inputs[e.key] = ctl; f.appendChild(ctl);
                if (e.kind !== "image" && e.kind !== "bg") {
                    var rs = h('<button class="btn btn-sm" type="button" style="margin-top:8px">Put back the original</button>'); rs.onclick = function () { dirty[e.key] = e.default; if (isMedia) ctl.setValue(e.default); else ctl.value = e.default; updateBar(); mark(); }; f.appendChild(rs);
                } else {
                    var rs2 = h('<button class="btn btn-sm" type="button" style="margin-top:8px">Put back the original photo</button>'); rs2.onclick = function () { dirty[e.key] = e.default; ctl.setValue(e.default); updateBar(); mark(); }; f.appendChild(rs2);
                }
                mark(); list.appendChild(f); shown++;
            });
            if (!shown) list.appendChild(h('<div class="empty">Nothing matches.</div>'));
        }
        function leaveOk() { return !Object.keys(dirty).length || confirm("You have unsaved changes. Leave without saving?"); }
        $("#tpPage", bar).onchange = function () { if (!leaveOk()) { this.value = state.textPage; return; } dirty = {}; state.textPage = this.value; updateBar(); draw(); };
        $("#tpKind", bar).onchange = draw; $("#tpQ", bar).oninput = draw;
        $("#tpDiscard", sbar).onclick = function () { dirty = {}; updateBar(); draw(); };
        $("#tpSave", sbar).onclick = async function () {
            var btn = this; btn.disabled = true; var keys = Object.keys(dirty);
            var byKey = {}; mf.entries.forEach(function (e) { byKey[e.key] = e; });
            var upserts = [], resets = [];
            keys.forEach(function (k) { if (dirty[k] === byKey[k].default) resets.push(k); else upserts.push({ key: k, value: dirty[k], updated_at: new Date().toISOString() }); });
            try {
                if (upserts.length) { var a = await sb.from("ci_content").upsert(upserts, { onConflict: "key" }); if (a.error) throw a.error; }
                if (resets.length) { var d = await sb.from("ci_content").delete().in("key", resets); if (d.error) throw d.error; }
                upserts.forEach(function (u) { over[u.key] = u.value; }); resets.forEach(function (k) { delete over[k]; });
                dirty = {}; updateBar(); draw(); toast("Saved. Refresh the website to see it."); try { localStorage.removeItem("ci_cache_v1"); } catch (e) { /* ignore */ }
            } catch (e) { fail(e); }
            btn.disabled = false;
        };
        host.__guard = leaveOk; draw();
    }

    /* ---------- policy / long pages ---------- */
    async function viewLegal(host) {
        var mf, res; try { mf = await getManifest(); } catch (e) { return fail(e); }
        var pages = [["refund", "Refund Policy"], ["terms", "Terms & Conditions"], ["privacy", "Privacy Policy"], ["policies", "Policies overview"]];
        tabsBar(host, pages, state.legalPage, function (p) { state.legalPage = p; go("legal"); });
        var key = "block." + state.legalPage, entry = mf.entries.filter(function (e) { return e.key === key; })[0];
        res = await sb.from("ci_content").select("*").eq("key", key).maybeSingle(); if (res.error) return fail(res.error);
        var html = res.data ? res.data.value : entry.default;
        host.appendChild(h('<p class="muted" style="margin-bottom:14px">Edit the full text of this page like a document. Use the buttons to make headings, lists, bold text and links. The page title at the top is under <b>Page Text &amp; Photos</b>.</p>'));
        var tb = h('<div class="tb"></div>');
        [["B", "bold", null, "Bold"], ["I", "italic", null, "Italic"], ["Heading", "formatBlock", "H2", "Big heading"], ["Sub-heading", "formatBlock", "H3", "Smaller heading"], ["Paragraph", "formatBlock", "P", "Normal text"], ["\u2022 List", "insertUnorderedList", null, "Bulleted list"], ["1. List", "insertOrderedList", null, "Numbered list"], ["Link", "link", null, "Add a link"], ["Unlink", "unlink", null, "Remove link"], ["Clear", "removeFormat", null, "Clear formatting"]].forEach(function (b) {
            var btn = h('<button type="button"></button>'); btn.textContent = b[0]; btn.title = b[3];
            btn.onmousedown = function (e) { e.preventDefault(); };
            btn.onclick = function () { ed.focus(); if (b[1] === "link") { var u = prompt("Web address (e.g. https://… or contact.html)"); if (u) document.execCommand("createLink", false, u); } else document.execCommand(b[1], false, b[2]); };
            tb.appendChild(btn);
        });
        var ed = h('<div class="editor" contenteditable="true"></div>'); ed.innerHTML = html;
        var code = h('<textarea class="htmlbox" hidden></textarea>');
        var tog = h('<label class="switch" style="margin:12px 0"><input type="checkbox"> Show the page code (advanced)</label>');
        $("input", tog).onchange = function () { if (this.checked) { code.value = ed.innerHTML; ed.hidden = tb.hidden = true; code.hidden = false; } else { ed.innerHTML = code.value; ed.hidden = tb.hidden = false; code.hidden = true; } };
        var save = h('<button class="btn btn-solid" type="button"><i class="fa-solid fa-floppy-disk"></i> Save page</button>');
        var reset = h('<button class="btn" type="button">Put back the original text</button>');
        function current() { return ($("input", tog).checked ? code.value : ed.innerHTML).trim(); }
        save.onclick = async function () {
            save.disabled = true;
            try {
                var v = current(), x;
                if (v === entry.default.trim()) x = await sb.from("ci_content").delete().eq("key", key); else x = await sb.from("ci_content").upsert({ key: key, value: v, updated_at: new Date().toISOString() }, { onConflict: "key" });
                if (x.error) throw x.error; toast("Page saved"); try { localStorage.removeItem("ci_cache_v1"); } catch (e) { /* ignore */ }
            } catch (e) { fail(e); } save.disabled = false;
        };
        reset.onclick = async function () { if (!(await confirmDlg("Throw away your changes and go back to the original text of this page?", "Put back original"))) return; var x = await sb.from("ci_content").delete().eq("key", key); if (x.error) return fail(x.error); toast("Original text restored"); go("legal"); };
        host.append(tb, ed, code, tog, h('<div class="bar"></div>'));
        $(".bar:last-child", host).append(save, reset);
    }

    /* ---------- business settings ---------- */
    async function viewSettings(host) {
        var res = await sb.from("ci_settings").select("*"); if (res.error) return fail(res.error);
        var s = {}; (res.data || []).forEach(function (r) { s[r.key] = r.value; });
        var F = [
            ["Contact details", [
                ["phone", "Phone number (shown on the website)", "text", "e.g. 083 531 9734"],
                ["whatsapp", "WhatsApp number", "text", "Used for every WhatsApp button and the booking page. e.g. 083 531 9734"],
                ["address", "Studio address", "textarea", "One line per row. Shown in the footer and on the Contact page."],
                ["maps_query", "Address used for the map", "text", "What Google Maps should search for, e.g. Concepto Ink, 48 1st Street, Orange Grove, Johannesburg"],
                ["hours", "Opening hours", "textarea", "One line per row, e.g. Monday - Saturday: 9:00 AM - 7:00 PM. Shown on the Contact page."]]],
            ["Bookings", [["booking_fee", "Booking fee (rand)", "number", "The amount clients pay on the booking page through PayFast. The website text updates automatically."]]],
            ["Social media", [
                ["instagram", "Instagram link", "text", "Full address starting with https://. Leave empty to hide the icon."],
                ["facebook", "Facebook link", "text", ""], ["tiktok", "TikTok link", "text", ""]]]
        ];
        var form = h("<form></form>");
        F.forEach(function (sec) {
            var card = h('<div class="card"><h3></h3></div>'); $("h3", card).textContent = sec[0]; card.appendChild(h('<div style="height:12px"></div>'));
            sec[1].forEach(function (f) {
                var lab = h("<label></label>"); lab.append(document.createTextNode(f[1]));
                var inp = document.createElement(f[2] === "textarea" ? "textarea" : "input"); if (f[2] === "textarea") inp.rows = 3; else inp.type = f[2] === "number" ? "number" : "text"; if (f[2] === "number") inp.step = "0.01";
                inp.name = f[0]; inp.value = s[f[0]] != null ? s[f[0]] : ""; lab.appendChild(inp);
                if (f[3]) lab.appendChild(h('<span class="hint"></span>')), $(".hint", lab).textContent = f[3];
                card.appendChild(lab);
            });
            form.appendChild(card);
        });
        var save = h('<button class="btn btn-solid" type="submit"><i class="fa-solid fa-floppy-disk"></i> Save settings</button>'); form.appendChild(save);
        form.onsubmit = async function (e) {
            e.preventDefault(); var rows = [];
            F.forEach(function (sec) { sec[1].forEach(function (f) { rows.push({ key: f[0], value: String(form.elements[f[0]].value).trim(), updated_at: new Date().toISOString() }); }); });
            var fee = parseFloat(form.elements.booking_fee.value); if (!(fee > 0)) return toast("Enter a booking fee greater than 0", true);
            for (var i = 0; i < rows.length; i++) { var k = rows[i]; if (["instagram", "facebook", "tiktok"].indexOf(k.key) > -1 && k.value && !/^https?:\/\//i.test(k.value)) return toast("Social links must start with https://", true); }
            save.disabled = true; var x = await sb.from("ci_settings").upsert(rows, { onConflict: "key" }); save.disabled = false;
            if (x.error) return fail(x.error); toast("Settings saved. Refresh the website to see them."); try { localStorage.removeItem("ci_cache_v1"); } catch (e2) { /* ignore */ }
        };
        host.appendChild(form);

        var pw = h('<form class="card"><h3>Change my password</h3><div style="height:12px"></div><label>New password<input type="password" name="p1" minlength="8" autocomplete="new-password"></label><label>Repeat new password<input type="password" name="p2" minlength="8" autocomplete="new-password"></label><button class="btn" type="submit">Change password</button></form>');
        pw.onsubmit = async function (e) {
            e.preventDefault(); if (pw.elements.p1.value !== pw.elements.p2.value) return toast("The two passwords do not match", true);
            var x = await sb.auth.updateUser({ password: pw.elements.p1.value }); if (x.error) return fail(x.error); pw.reset(); toast("Password changed");
        };
        host.appendChild(pw);
    }

    /* =====================================================
       NAVIGATION + LOGIN
    ===================================================== */
    var TABS = {
        dashboard: ["Dashboard", viewDashboard], bookings: ["Bookings", viewBookings], services: ["Prices & Services", viewServices],
        gallery: ["Gallery", viewGallery], faqs: ["FAQs", viewFaqs], aftercare: ["Tattoo Aftercare", viewAftercare],
        text: ["Page Text & Photos", viewText], legal: ["Policy Pages", viewLegal], settings: ["Business Settings", viewSettings]
    };
    var currentTab = "dashboard";

    async function go(tab) {
        var view = $("#view");
        if (view.__guard && tab !== "text" && !view.__guard()) return;
        view.dispatchEvent(new Event("ci-leave"));
        if (!TABS[tab]) tab = "dashboard"; currentTab = tab; history.replaceState(null, "", "#" + tab);
        $$("#nav button").forEach(function (b) { b.classList.toggle("active", b.dataset.tab === tab); });
        $("#pageTitle").textContent = TABS[tab][0]; document.body.classList.remove("nav-open");
        var fresh = view.cloneNode(false); fresh.id = "view"; view.replaceWith(fresh); fresh.__guard = null;
        try { await TABS[tab][1](fresh); } catch (e) { fail(e); }
        window.scrollTo(0, 0);
    }

    async function refreshBadge() {
        var r = await sb.from("ci_bookings").select("id", { count: "exact", head: true }).eq("status", "paid").eq("handled", false);
        var b = $("#bkBadge"); if (r.count) { b.textContent = r.count; b.hidden = false; } else b.hidden = true;
    }

    function showLogin(msg) { $("#app").hidden = true; $("#login").hidden = false; $("#loginError").textContent = msg || ""; }

    async function enter() {
        var r = await sb.rpc("ci_is_admin");
        if (r.error || !r.data) {
            await sb.auth.signOut(); return showLogin(r.error ? r.error.message + " (have the SQL files been run?)" : "This email is not on the admin list. Add it to the ci_admins table in Supabase.");
        }
        $("#login").hidden = true; $("#app").hidden = false; refreshBadge();
        go((location.hash || "#dashboard").slice(1));
    }

    async function boot() {
        try {
            try { cfg = await fetch("/api/config").then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
            catch (e) { cfg = window.CI_CONFIG; }
            if (!cfg || !cfg.supabaseUrl || /YOUR-PROJECT/.test(cfg.supabaseUrl)) throw new Error("Supabase is not configured. Add the SUPABASE_URL and SUPABASE_ANON_KEY variables in Vercel, then redeploy.");
            sb = supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        } catch (e) { return showLogin(e.message); }

        $("#loginForm").addEventListener("submit", async function (e) {
            e.preventDefault(); var btn = $("#loginBtn"); btn.disabled = true; $("#loginError").textContent = "";
            var r = await sb.auth.signInWithPassword({ email: $("#loginEmail").value.trim(), password: $("#loginPassword").value });
            btn.disabled = false; if (r.error) return ($("#loginError").textContent = r.error.message);
            enter();
        });
        $("#signOut").onclick = async function () { await sb.auth.signOut(); showLogin(); };
        $("#menuBtn").onclick = function () { document.body.classList.toggle("nav-open"); };
        $$("#nav button").forEach(function (b) { b.onclick = function () { go(b.dataset.tab); }; });

        var s = await sb.auth.getSession();
        if (s.data && s.data.session) enter(); else showLogin();
    }

    boot();
})();
