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
menuToggle.addEventListener("click", () => {
  flash(menuToggle);
  projectList.classList.toggle("open");
});
projectList.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    flash(link);
    setTimeout(() => projectList.classList.remove("open"), 300); // Liste schließt sich nach dem Klick
  });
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

// Galerie: linke Bildhälfte = zurück, rechte Bildhälfte = weiter
document.querySelectorAll(".gallery").forEach((gallery) => {
  const items = gallery.children; // jedes Bild, Video oder Bildpaar ist ein Schritt der Galerie
  if (items.length < 2) return;
  gallery.classList.add("multi");

  let index = 0;

  // Liegt die Maus in der linken Hälfte des gerade sichtbaren Bildes?
  const isLeft = (e) => {
    const r = items[index].getBoundingClientRect();
    return e.clientX - r.left < r.width / 2;
  };

  // Pfeil passend zur Bildhälfte anzeigen
  const updateArrow = (e) => {
    const left = isLeft(e);
    gallery.classList.toggle("left", left);
    gallery.classList.toggle("right", !left);
  };

  gallery.addEventListener("mousemove", updateArrow);

  gallery.addEventListener("click", (e) => {
    const step = isLeft(e) ? -1 : 1; // zuerst messen, solange das Bild noch sichtbar ist
    items[index].classList.remove("active");
    if (items[index].tagName === "VIDEO") items[index].pause();
    index = (index + step + items.length) % items.length;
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

// GIFs: jedes Mal von vorne starten, sobald sie ins Bild kommen
// (beim Hinscrollen und beim Durchklicken der Galerie)
const restartGif = (img) => {
  const src = img.src;
  img.src = "";
  img.src = src;
};
const gifObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) restartGif(entry.target);
  });
}, { threshold: 0.1 }); // 0.1 = sobald 10 % des GIFs zu sehen sind
document.querySelectorAll('img[src$=".gif"]').forEach((img) => gifObserver.observe(img));
