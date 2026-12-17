// Kurz dunkelgrau aufleuchten, wenn man auf etwas klickt
const flash = (el) => {
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 300); // 300 = Dauer in Millisekunden
};

document.querySelector(".mail").addEventListener("click", (e) => flash(e.currentTarget));

// Name oben links: zurück ganz nach oben, wie beim Öffnen der Seite
document.querySelector(".home").addEventListener("click", (e) => {
  e.preventDefault();
  flash(e.currentTarget);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Projektliste oben rechts: "Projekte" klappt die Liste auf und zu
const menuToggle = document.querySelector(".menu-toggle");
const projectList = document.querySelector(".project-list");
const showList = (open) => {
  projectList.classList.toggle("open", open);
  menuToggle.classList.toggle("flash", open); // "Projekte" bleibt grau, solange die Liste offen ist
  document.body.classList.toggle("menu-open", open); // Handy: Seite dahinter wird dunkler (siehe style.css)
};
menuToggle.addEventListener("click", () => showList(!projectList.classList.contains("open")));
projectList.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault(); // sonst bleibt "#projekt-3" in der Adresse und man landet beim Neuladen immer wieder dort
    document.querySelector(link.getAttribute("href")).scrollIntoView();
    flash(link);
    setTimeout(() => showList(false), 300); // Liste schließt sich nach dem Klick
  });
});

// Liste offen: ein Klick irgendwo außerhalb der Projektzeilen schließt sie
document.addEventListener("click", (e) => {
  if (!projectList.classList.contains("open")) return;
  if (e.target.closest(".menu-toggle, .project-list a")) return;
  showList(false);
  if (e.target.closest("main")) e.stopPropagation(); // dieser Klick soll kein Bild weiterblättern und keinen Text ausklappen
}, true);

// Steht noch ein "#projekt-…" in der Adresse, wird es nach dem Laden entfernt
window.addEventListener("load", () => {
  if (location.hash) history.replaceState(null, "", location.pathname);
});

// Text ausklappen: Klick auf das + öffnet, Klick auf das − schließt
document.querySelectorAll(".project").forEach((project) => {
  const button = project.querySelector(".toggle");
  const info = project.querySelector(".info");
  if (!button || !info) return;

  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", () => {
    flash(button); // nur das Plus wird kurz grau
    const open = info.classList.toggle("open");
    button.textContent = open ? "−" : "+";
    button.classList.toggle("open", open); // Plus wird zu Minus
    button.setAttribute("aria-expanded", String(open));
  });
});

// Alle Bilder in einem Galerie-Schritt (ein einzelnes Bild oder mehrere in einem div)
const imagesIn = (item) => (item.tagName === "IMG" ? [item] : [...item.querySelectorAll("img")]);

// GIF von vorne starten
const restartGif = (img) => {
  const src = img.src;
  img.src = "";
  img.src = src;
};

// Galerie: linke Bildhälfte = zurück, rechte Bildhälfte = weiter
document.querySelectorAll(".gallery").forEach((gallery) => {
  const items = gallery.children; // jedes Bild, Video oder Bildpaar ist ein Schritt der Galerie
  if (items.length < 2) return;
  gallery.classList.add("multi");

  let index = 0;  // Bild, das gerade zu sehen ist
  let wanted = 0; // Bild, das als Nächstes kommen soll

  // Liegt die Maus in der linken Hälfte des gerade sichtbaren Bildes?
  // (Lädt das Bild noch, hat es keine Breite: dann gilt die Breite vom Bild davor.)
  let box;
  const isLeft = (e) => {
    const r = items[index].getBoundingClientRect();
    if (r.width > 0 || !box) box = r;
    return e.clientX - box.left < box.width / 2;
  };

  // Pfeil passend zur Bildhälfte anzeigen
  const updateArrow = (e) => {
    const left = isLeft(e);
    gallery.classList.toggle("left", left);
    gallery.classList.toggle("right", !left);
  };

  gallery.addEventListener("mousemove", updateArrow);

  // Alle Bilder der Galerie schon laden, bevor man zu ihr scrollt, damit der Klick sofort reagiert
  new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    gallery.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
  }, { rootMargin: "100%" }).observe(gallery); // 100% = eine Bildschirmhöhe vorher

  gallery.addEventListener("click", async (e) => {
    const step = isLeft(e) ? -1 : 1;
    const next = (wanted + step + items.length) % items.length;
    wanted = next;

    const loaded = Promise.all(imagesIn(items[next]).map((img) => {
      img.loading = "eager";
      if (img.complete && img.src.endsWith(".gif")) restartGif(img);
      return img.decode().catch(() => {});
    }));

    // Kurz auf das neue Bild warten, damit nichts schwarz aufblitzt.
    // Nach spätestens 200 Millisekunden geht es aber auf jeden Fall weiter.
    await Promise.race([loaded, new Promise((done) => setTimeout(done, 200))]);
    if (wanted !== next) return; // inzwischen wurde schon weitergeklickt

    // Höhe festhalten, bis das neue Bild da ist, damit nichts zusammenklappt
    gallery.style.minHeight = gallery.offsetHeight + "px";
    loaded.then(() => { if (wanted === next) gallery.style.minHeight = ""; });

    items[index].classList.remove("active");
    if (items[index].tagName === "VIDEO") items[index].pause();
    index = next;
    items[index].classList.add("active");
    if (items[index].tagName === "VIDEO") items[index].play();
    updateArrow(e); // neues Bild kann breiter/schmaler sein -> Pfeil sofort anpassen
  });
});

// Videos: von allein und endlos abspielen (wie ein GIF)
// Falls der Browser das automatische Starten blockiert, startet das Video beim ersten Scrollen/Klicken.
const playVideos = () => {
  document.querySelectorAll("video.active").forEach((video) => {
    video.muted = true;
    video.play().catch(() => {});
  });
};
playVideos();
window.addEventListener("scroll", playVideos, { once: true });
window.addEventListener("click", playVideos, { once: true });

// GIFs: jedes Mal von vorne starten, sobald man zu ihnen scrollt
const gifObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const gallery = entry.target;
    if (!entry.isIntersecting) return;
    gallery.querySelectorAll('img.active[src$=".gif"], .active img[src$=".gif"]').forEach((img) => {
      if (!img.complete) return; // lädt noch, startet also sowieso von vorne
      gallery.style.minHeight = gallery.offsetHeight + "px"; // Höhe festhalten, damit nichts zusammenklappt
      restartGif(img);
      img.decode().catch(() => {}).then(() => (gallery.style.minHeight = ""));
    });
  });
}, { threshold: 0.1 }); // 0.1 = sobald 10 % der Galerie zu sehen sind
document.querySelectorAll(".gallery").forEach((gallery) => gifObserver.observe(gallery));
