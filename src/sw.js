/* Service worker del editor de plano eléctrico.
   - Guarda en el aparato lo necesario para abrir sin internet.
   - Con internet, la página se pide siempre al sitio (así llega la versión nueva) y se guarda copia.
   - Sin internet, o con señal tan mala que tarda más de 4 segundos, abre la última copia guardada.
   build.py cambia @@VERSION@@ cada vez que cambia algo, y así el navegador instala el service worker nuevo. */
var VERSION = "@@VERSION@@";
var CACHE = "plano-" + VERSION;
var INDEX = new URL("index.html", self.registration.scope).href;
var ARCHIVOS = ["index.html", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
                "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"];
var ESPERA_MS = 4000;

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ARCHIVOS.map(function (u) {
        return fetch(u, { cache: "reload" }).then(function (r) {
          if (r.ok) return c.put(new URL(u, self.registration.scope).href, r);
          if (u === "index.html") throw new Error("sin index.html");
        }, function (err) {
          if (u === "index.html") throw err;   // lo demás puede faltar; la página no
        });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.filter(function (n) { return n.indexOf("plano-") === 0 && n !== CACHE; })
        .map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* una respuesta con redirección no se puede entregar a una navegación: se rehace limpia */
function limpia(r) {
  if (!r.redirected) return r;
  return r.blob().then(function (b) {
    return new Response(b, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
  });
}

/* la página: primero la red (sin usar la copia vieja del navegador), y si no llega a tiempo, la copia guardada */
function pagina() {
  var red = fetch(INDEX, { cache: "no-cache" }).then(function (r) {
    if (r && r.ok) {
      var copia = r.clone();
      caches.open(CACHE).then(function (c) { c.put(INDEX, copia); });
    }
    return r;
  });
  var tarde = new Promise(function (res) { setTimeout(function () { res(null); }, ESPERA_MS); });
  return Promise.race([red.catch(function () { return null; }), tarde]).then(function (r) {
    if (r && r.ok) return limpia(r);
    return caches.match(INDEX).then(function (c) { return c || red.then(limpia); });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") { e.respondWith(pagina()); return; }
  if (/\/sw\.js$/.test(url.pathname)) return;
  /* los catálogos de las tiendas (carpeta «catalogos»): primero la red, así llegan los precios nuevos; sin internet, la última copia */
  if (/\/catalogos\//.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then(function (r) {
      if (r && r.ok && r.type === "basic") {
        var copia = r.clone();
        caches.open(CACHE).then(function (ca) { ca.put(req, copia); });
      }
      return r;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (c) {
      return c || fetch(req).then(function (r) {
        if (r && r.ok && r.type === "basic") {
          var copia = r.clone();
          caches.open(CACHE).then(function (ca) { ca.put(req, copia); });
        }
        return r;
      });
    })
  );
});
