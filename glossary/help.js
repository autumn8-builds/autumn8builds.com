// (?) help buttons. Each <a class="tip" data-tip="id" href=".../glossary/#id"> opens a short
// definition from help-terms.js. Without JavaScript the link just goes to the glossary entry.
(function () {
  var terms = window.A8B_TERMS || {};
  var pop = null, openBtn = null;

  function close(returnFocus) {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    if (openBtn) {
      openBtn.setAttribute("aria-expanded", "false");
      if (returnFocus) openBtn.focus();
    }
    openBtn = null;
  }

  function place(btn) {
    // Position under the button, measured from whatever element the box is placed against.
    var r = btn.getBoundingClientRect();
    var base = (pop.offsetParent || document.body).getBoundingClientRect();
    var w = pop.offsetWidth;
    var vw = document.documentElement.clientWidth;
    var left = Math.min(Math.max(12, r.left - 16), vw - w - 12);
    pop.style.left = (left - base.left) + "px";
    pop.style.top = (r.bottom + 10 - base.top) + "px"; // the circle ends about 2px below the text line
  }

  function open(btn) {
    var t = terms[btn.getAttribute("data-tip")];
    if (!t) return false;
    if (!pop) {
      pop = document.createElement("div");
      pop.className = "tip-pop";
      pop.id = "tip-pop";
      pop.setAttribute("role", "dialog");
      pop.hidden = true;
      pop.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { e.preventDefault(); close(true); }
      });
      // Tabbing out of the box closes it and carries on from where the button was.
      pop.addEventListener("focusout", function (e) {
        if (e.relatedTarget && !pop.contains(e.relatedTarget)) close(false);
      });
    }
    pop.innerHTML = "";
    var h = document.createElement("h4"); h.id = "tip-pop-h"; h.textContent = t.term;
    var p = document.createElement("p"); p.textContent = t.short;
    var a = document.createElement("a"); a.href = btn.href; a.textContent = "Read more in the glossary";
    var x = document.createElement("button"); x.type = "button"; x.className = "tip-x";
    x.setAttribute("aria-label", "Close"); x.textContent = "\u00d7";
    x.addEventListener("click", function () { close(true); });
    pop.setAttribute("aria-labelledby", "tip-pop-h");
    pop.append(x, h, p, a);
    btn.after(pop); // right after the button, so keyboard order stays in place
    pop.hidden = false;
    openBtn = btn;
    btn.setAttribute("aria-expanded", "true");
    place(btn);
    x.focus({ preventScroll: true });
    return true;
  }

  document.querySelectorAll("a.tip[data-tip]").forEach(function (btn) {
    if (!terms[btn.getAttribute("data-tip")]) return;
    btn.setAttribute("role", "button");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "tip-pop");
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (openBtn === btn) { close(false); return; }
      close(false);
      open(btn);
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === " ") { e.preventDefault(); btn.click(); }
    });
  });

  document.addEventListener("click", function (e) {
    if (pop && !pop.hidden && !pop.contains(e.target) && !e.target.closest("a.tip")) close(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close(true);
  });
  window.addEventListener("resize", function () { if (openBtn) place(openBtn); });
})();
