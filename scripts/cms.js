/* =========================================================
   CONCEPTO INK: CONTENT LOADER
   Loads everything the owner edits in /admin.html from Supabase
   and puts it on the page. The text already written in each HTML
   file is the fallback if Supabase can't be reached.
========================================================= */
(function () {
    "use strict";

    var CACHE_KEY = "ci_cache_v1";
    var page = document.documentElement.getAttribute("data-page") || "";
    var SERVICE_PAGES = { tattoo: 1, piercing: 1, beauty: 1 };
    var FAQ_PAGES = { home: 1, tattoo: 1, piercing: 1, beauty: 1 };

    /* ---------- helpers ---------- */
    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    // Remove anything that could run code from admin-written HTML.
    function clean(html) {
        var t = document.createElement("template");
        t.innerHTML = String(html == null ? "" : html);
        t.content.querySelectorAll("script,iframe,object,embed,style,link,meta,base,form").forEach(function (n) { n.remove(); });
        t.content.querySelectorAll("*").forEach(function (el) {
            Array.prototype.slice.call(el.attributes).forEach(function (a) {
                if (/^on/i.test(a.name) || /^\s*(javascript|data):/i.test(a.value) && a.name !== "src" || a.name === "data-reveal") el.removeAttribute(a.name);
            });
        });
        return t.innerHTML;
    }

    function digits(v) {
        var d = String(v || "").replace(/\D/g, "");
        if (d.charAt(0) === "0") d = "27" + d.slice(1);
        return d;
    }

    function money(n) { return "R" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

    function minPrice(items) {
        var best = null;
        items.forEach(function (it) {
            var m = String(it.price_text || "").match(/R\s?([\d,]+)/);
            if (m) { var v = parseInt(m[1].replace(/,/g, ""), 10); if (best === null || v < best) best = v; }
        });
        return best;
    }

    /* ---------- Supabase (public, read-only) ---------- */
    var cfgPromise;
    function config() {
        if (!cfgPromise) {
            cfgPromise = fetch("/api/config").then(function (r) {
                if (!r.ok) throw new Error("config " + r.status);
                return r.json();
            }).catch(function (err) {
                if (window.CI_CONFIG && window.CI_CONFIG.supabaseUrl && !/YOUR-PROJECT/.test(window.CI_CONFIG.supabaseUrl)) return window.CI_CONFIG;
                throw err;
            });
        }
        return cfgPromise;
    }
    function rest(c, path) {
        var h = { apikey: c.supabaseAnonKey };
        if (String(c.supabaseAnonKey).indexOf("eyJ") === 0) h.Authorization = "Bearer " + c.supabaseAnonKey;
        return fetch(c.supabaseUrl + "/rest/v1/" + path, { headers: h }).then(function (r) {
            if (!r.ok) throw new Error(path + " " + r.status);
            return r.json();
        });
    }

    function fetchAll() {
        return config().then(function (c) {
            if (!c.supabaseUrl || !c.supabaseAnonKey) throw new Error("Supabase is not configured");
            var q = [
                rest(c, "ci_content?select=key,value"),
                rest(c, "ci_settings?select=key,value")
            ];
            var wantServices = SERVICE_PAGES[page], wantFaq = FAQ_PAGES[page], wantAfter = page === "tattoo", wantGal = page === "gallery";
            q.push(wantServices ? rest(c, "ci_service_groups?select=*&active=eq.true&order=sort_order.asc") : Promise.resolve(null));
            q.push(wantServices ? rest(c, "ci_services?select=*&active=eq.true&order=sort_order.asc") : Promise.resolve(null));
            q.push(wantFaq ? rest(c, "ci_faqs?select=*&active=eq.true&order=sort_order.asc") : Promise.resolve(null));
            q.push(wantAfter ? rest(c, "ci_aftercare?select=*&active=eq.true&order=sort_order.asc") : Promise.resolve(null));
            q.push(wantGal ? rest(c, "ci_gallery?select=*&active=eq.true&order=sort_order.asc") : Promise.resolve(null));
            return Promise.all(q);
        }).then(function (r) {
            var data = { content: {}, settings: {} };
            r[0].forEach(function (x) { data.content[x.key] = x.value; });
            r[1].forEach(function (x) { data.settings[x.key] = x.value; });
            if (r[2]) { data.groups = r[2]; data.services = r[3] || []; }
            if (r[4]) data.faqs = r[4];
            if (r[5]) data.aftercare = r[5];
            if (r[6]) data.gallery = r[6];
            return data;
        });
    }

    function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) { return null; } }
    function writeCache(d) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (e) { /* storage full or blocked */ } }

    /* ---------- apply: text, images, SEO ---------- */
    function applyContent(content) {
        document.querySelectorAll("[data-cms]").forEach(function (el) {
            var k = el.getAttribute("data-cms");
            if (content[k] != null) el.textContent = content[k];
        });
        document.querySelectorAll("[data-cms-html]").forEach(function (el) {
            var k = el.getAttribute("data-cms-html");
            if (content[k] != null) el.innerHTML = clean(content[k]);
        });
        document.querySelectorAll("[data-cms-img]").forEach(function (el) {
            var k = el.getAttribute("data-cms-img");
            if (content[k]) { el.setAttribute("src", content[k]); el.removeAttribute("srcset"); }
        });
        document.querySelectorAll("[data-cms-bg]").forEach(function (el) {
            var k = el.getAttribute("data-cms-bg");
            if (content[k]) el.style.backgroundImage = 'url("' + String(content[k]).replace(/"/g, "%22") + '")';
        });
        document.querySelectorAll('[data-ci="block"]').forEach(function (el) {
            var v = content[el.getAttribute("data-ci-key")];
            if (v) el.innerHTML = clean(v);
        });
        var t = content["seo." + page + ".title"], d = content["seo." + page + ".description"];
        if (t) {
            document.title = t;
            ["og:title", "twitter:title"].forEach(function (n) {
                var m = document.querySelector('meta[property="' + n + '"],meta[name="' + n + '"]'); if (m) m.setAttribute("content", t);
            });
        }
        if (d) {
            ["description", "og:description", "twitter:description"].forEach(function (n) {
                var m = document.querySelector('meta[name="' + n + '"],meta[property="' + n + '"]'); if (m) m.setAttribute("content", d);
            });
        }
    }

    /* ---------- apply: business settings ---------- */
    function applySettings(s) {
        var lines = function (v) { return String(v || "").split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean); };

        if (s.phone) {
            document.querySelectorAll('[data-set="phone"]').forEach(function (el) { el.textContent = s.phone; });
            document.querySelectorAll('a[href^="tel:"]').forEach(function (a) { a.setAttribute("href", "tel:+" + digits(s.phone)); });
        }
        if (s.address) {
            var L = lines(s.address);
            document.querySelectorAll('[data-set="address_br"]').forEach(function (el) { el.innerHTML = L.map(esc).join("<br>"); });
            var inline = L.map(function (l, i) { return i < L.length - 1 && !/[,.]$/.test(l) ? l + "," : l; }).join(" ");
            document.querySelectorAll('[data-set="address_inline"]').forEach(function (el) { el.textContent = inline; });
        }
        if (s.hours) {
            document.querySelectorAll('[data-set="hours"]').forEach(function (el) {
                el.innerHTML = lines(s.hours).map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("");
            });
        }
        if (s.maps_query) {
            var enc = encodeURIComponent(s.maps_query);
            document.querySelectorAll('a[href*="google.com/maps/search"]').forEach(function (a) {
                a.setAttribute("href", "https://www.google.com/maps/search/?api=1&query=" + enc);
            });
            document.querySelectorAll('iframe[src*="google.com/maps"]').forEach(function (f) {
                f.setAttribute("src", "https://www.google.com/maps?q=" + enc + "&output=embed");
            });
        }
        if (s.whatsapp) {
            var wa = digits(s.whatsapp);
            document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
                a.setAttribute("href", a.getAttribute("href").replace(/wa\.me\/\d+/, "wa.me/" + wa));
            });
        }
        [["instagram", "instagram.com"], ["facebook", "facebook.com"], ["tiktok", "tiktok.com"]].forEach(function (p) {
            if (!(p[0] in s)) return;
            document.querySelectorAll('a[href*="' + p[1] + '"]').forEach(function (a) {
                if (s[p[0]]) { a.setAttribute("href", s[p[0]]); a.style.display = ""; }
                else a.style.display = "none";
            });
        });
        var fee = parseFloat(s.booking_fee);
        if (fee > 0) {
            var txt = money(fee % 1 ? fee.toFixed(2) : fee);
            document.querySelectorAll("[data-fee]").forEach(function (el) { el.textContent = txt; });
            if (fee !== 200) {
                var re = /R200(?=\s+(?:booking|Booking|fee|deposit))/g;
                var scope = document.querySelectorAll("main, .footer");
                scope.forEach(function (root) {
                    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, hits = [];
                    while ((n = w.nextNode())) { if (re.test(n.nodeValue)) hits.push(n); re.lastIndex = 0; }
                    hits.forEach(function (n) { n.nodeValue = n.nodeValue.replace(re, txt); });
                });
            }
        }
        window.CI = window.CI || {};
        window.CI.settings = s;
        window.CI.whatsapp = s.whatsapp ? digits(s.whatsapp) : null;
        window.CI.fee = fee > 0 ? fee : 200;
    }

    /* ---------- apply: structured sections ---------- */
    function renderServices(groups, services) {
        var grid = document.querySelector('[data-ci="services"]');
        if (!grid || !groups) return;
        var mine = groups.filter(function (g) { return g.page === page; });
        if (!groups.length) return;                                  // not set up yet: keep the original markup
        document.querySelectorAll("[data-ci-static],[data-ci-gen]").forEach(function (n) { n.remove(); });
        var host = document.querySelector("main") || document.body;
        var trig = "", modals = "";
        mine.forEach(function (g) {
            var items = services.filter(function (s) { return s.group_id === g.id; });
            var from = g.from_text || (minPrice(items) !== null ? money(minPrice(items)) : "");
            var mid = "ciModal-" + g.id;
            trig += '<button class="service-trigger in-view" data-modal-open="' + mid + '">' +
                (from ? '<div class="service-trigger-from">FROM<strong>' + esc(from) + "</strong></div>" : "") +
                '<div class="service-trigger-icon"><i class="fa-solid ' + esc(g.icon || "fa-star") + '"></i></div>' +
                "<h3>" + esc(g.title) + "</h3><p>" + esc(g.blurb) + '</p><span class="service-trigger-cta">View Pricing <i class="fa-solid fa-arrow-right"></i></span></button>';
            var body = "";
            if (g.layout === "chips") {
                body = '<div class="piercing-group"><div class="piercing-list">' + items.map(function (s) {
                    var lab = s.booking_label || (s.name + " — " + s.price_text);
                    return '<button class="piercing-item" data-booking="' + esc(lab) + '"><span>' + esc(s.name) + "</span><strong>" + esc(s.price_text) + "</strong></button>";
                }).join("") + "</div></div>";
            } else {
                body = items.map(function (s) {
                    var lab = s.booking_label || (s.name + " — " + s.price_text);
                    return '<div class="service-row"><div class="service-row-info"><h4>' + esc(s.name) + "</h4>" + (s.description ? "<p>" + esc(s.description) + "</p>" : "") +
                        '</div><div class="service-row-right"><div class="service-row-price">' + esc(s.price_text) + (s.unit_text ? "<br><small>" + esc(s.unit_text) + "</small>" : "") +
                        '</div><button class="service-row-book" data-booking="' + esc(lab) + '">Book This</button></div></div>';
                }).join("");
            }
            modals += '<div class="service-modal" data-ci-gen="1" id="' + mid + '" aria-hidden="true"><div class="service-modal-panel">' +
                '<button class="service-modal-close" data-modal-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button>' +
                (g.modal_eyebrow ? '<span class="service-modal-eyebrow">' + esc(g.modal_eyebrow) + "</span>" : "") +
                "<h3>" + esc(g.modal_title || g.title) + (g.modal_accent ? " <span>" + esc(g.modal_accent) + "</span>" : "") + "</h3>" +
                (g.modal_intro ? '<p class="service-modal-intro">' + esc(g.modal_intro) + "</p>" : "") +
                '<div class="service-modal-list">' + body + "</div></div></div>";
        });
        grid.innerHTML = trig;
        host.insertAdjacentHTML("beforeend", modals);
    }

    function answerHtml(a) {
        a = String(a || "");
        if (/<\w/.test(a)) return clean(a);
        return a.split(/\n{2,}|\n/).filter(Boolean).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    }

    function renderFaq(faqs) {
        var list = document.querySelector('[data-ci="faq"]');
        if (!list || !faqs) return;
        var mine = faqs.filter(function (f) { return f.page === page; });
        if (!faqs.length) return;
        list.innerHTML = mine.map(function (f) {
            return '<details class="faq-item in-view"><summary>' + esc(f.question) + '</summary><div class="faq-answer">' + answerHtml(f.answer) + "</div></details>";
        }).join("");
        var sec = list.closest("section");
        if (sec) sec.style.display = mine.length ? "" : "none";
    }

    function renderAftercare(items) {
        var grid = document.querySelector('[data-ci="aftercare"]');
        if (!grid || !items || !items.length) return;
        grid.innerHTML = items.map(function (a, i) {
            return '<article class="aftercare-card in-view"><div class="aftercare-number">' + String(i + 1).padStart(2, "0") + "</div>" +
                '<div class="aftercare-icon"><i class="fa-solid ' + esc(a.icon || "fa-star") + '"></i></div><h3>' + esc(a.title) + "</h3><p>" + esc(a.text) + "</p></article>";
        }).join("");
    }

    var CAT = { tattoo: "TATTOO", piercing: "PIERCING", beauty: "BEAUTY" };
    function renderGallery(items) {
        var grid = document.querySelector('[data-ci="gallery"]');
        if (!grid || !items || !items.length) return;
        grid.innerHTML = items.map(function (g) {
            var alt = g.alt || ("Concepto Ink " + g.category + (g.caption ? " — " + g.caption : ""));
            return '<div class="gallery-item in-view" data-category="' + esc(g.category) + '"><div class="gallery-item-badge">' + esc(CAT[g.category] || g.category.toUpperCase()) +
                '</div><img width="900" height="900" src="' + esc(g.url) + '" alt="' + esc(alt) + '" loading="lazy"><div class="gallery-item-overlay"><span>' + esc(g.caption || "") + "</span></div></div>";
        }).join("");
        if (window.CIGallery) window.CIGallery.refresh();
    }

    function applyAll(data) {
        if (!data) return;
        applyContent(data.content || {});
        applySettings(data.settings || {});
        renderServices(data.groups, data.services || []);
        renderFaq(data.faqs);
        renderAftercare(data.aftercare);
        renderGallery(data.gallery);
        document.dispatchEvent(new CustomEvent("ci:ready"));
    }

    function init() {
        var cached = readCache();
        var cacheStr = cached ? JSON.stringify(cached) : "";
        if (cached) applyAll(cached);
        document.documentElement.classList.remove("ci-wait");

        fetchAll().then(function (fresh) {
            var merged = Object.assign({}, cached || {}, fresh);
            var s = JSON.stringify(merged);
            writeCache(merged);
            if (s !== cacheStr) applyAll(merged);
        }).catch(function (err) {
            console.warn("Concepto Ink: showing built-in content.", err);
        }).then(function () {
            document.documentElement.classList.remove("ci-wait");
        });
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
