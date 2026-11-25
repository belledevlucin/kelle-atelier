/* ==========================================================================
   KeLle Atelier — interações
   Tudo é progressivo: sem JavaScript, o conteúdo continua visível e navegável.
   ========================================================================== */
(function () {
  "use strict";

  var raiz = document.documentElement;
  var corpo = document.body;
  var movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ponteiroFino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function guardar(chave, valor) {
    try { sessionStorage.setItem(chave, valor); } catch (e) { /* armazenamento indisponível */ }
  }

  /* ---------- 1. Abertura, chegada e saída de páginas ---------- */
  function marcarCarregado() {
    requestAnimationFrame(function () { raiz.classList.add("carregado"); });
  }

  function iniciarEntrada() {
    var abertura = document.querySelector(".abertura");
    var cortina = document.querySelector(".cortina");

    if (movimentoReduzido) {
      raiz.classList.remove("primeira-visita", "chegando");
      guardar("ka-visitou", "1");
      raiz.classList.add("carregado");
      return;
    }

    if (raiz.classList.contains("primeira-visita") && abertura) {
      guardar("ka-visitou", "1");
      setTimeout(function () {
        abertura.classList.add("sai");
        setTimeout(marcarCarregado, 450);
        abertura.addEventListener("transitionend", function () {
          raiz.classList.remove("primeira-visita");
        }, { once: true });
      }, 1900);
      return;
    }

    if (raiz.classList.contains("chegando") && cortina) {
      requestAnimationFrame(function () {
        raiz.classList.remove("chegando");
        cortina.classList.add("sobe");
        setTimeout(marcarCarregado, 350);
        cortina.addEventListener("transitionend", function () {
          cortina.classList.remove("sobe");
        }, { once: true });
      });
      return;
    }

    marcarCarregado();
  }

  function linkInterno(a, evento) {
    if (!a || evento.defaultPrevented || evento.button !== 0) return false;
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return false;
    if (a.target && a.target !== "_self") return false;
    if (a.hasAttribute("download")) return false;
    var href = a.getAttribute("href") || "";
    if (!/\.html(#.*)?$/.test(href)) return false;
    var destino = new URL(a.href, location.href);
    if (destino.origin !== location.origin) return false;
    if (destino.pathname === location.pathname) return false;
    return true;
  }

  document.addEventListener("click", function (evento) {
    var a = evento.target.closest("a");
    if (movimentoReduzido || !linkInterno(a, evento)) return;
    evento.preventDefault();
    guardar("ka-transicao", "1");
    raiz.classList.add("saindo");
    setTimeout(function () { window.location.href = a.href; }, 720);
  });

  window.addEventListener("pageshow", function (evento) {
    if (evento.persisted) {
      raiz.classList.remove("saindo", "chegando");
      raiz.classList.add("carregado");
    }
  });

  /* ---------- 2. Cabeçalho ---------- */
  var cabecalho = document.querySelector(".cabecalho");
  var ultimoY = window.scrollY;

  function atualizarCabecalho() {
    if (!cabecalho) return;
    var y = window.scrollY;
    cabecalho.classList.toggle("rolou", y > 30);
    var descendo = y > ultimoY && y > 320;
    if (!corpo.classList.contains("menu-aberto")) {
      cabecalho.classList.toggle("oculto", descendo);
    }
    ultimoY = y;
  }

  /* ---------- 3. Menu (celular) ---------- */
  var botaoMenu = document.querySelector(".menu-botao");
  var navegacao = document.getElementById("navegacao");

  function fecharMenu() {
    corpo.classList.remove("menu-aberto");
    if (botaoMenu) {
      botaoMenu.setAttribute("aria-expanded", "false");
      botaoMenu.querySelector(".menu-botao__texto").textContent = "Menu";
    }
  }

  if (botaoMenu && navegacao) {
    botaoMenu.addEventListener("click", function () {
      var aberto = corpo.classList.toggle("menu-aberto");
      botaoMenu.setAttribute("aria-expanded", String(aberto));
      botaoMenu.querySelector(".menu-botao__texto").textContent = aberto ? "Fechar" : "Menu";
      if (aberto) {
        cabecalho.classList.remove("oculto");
        var primeiro = navegacao.querySelector("a");
        if (primeiro) setTimeout(function () { primeiro.focus({ preventScroll: true }); }, 350);
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && corpo.classList.contains("menu-aberto")) {
        fecharMenu();
        botaoMenu.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 820) fecharMenu();
    });
  }

  /* ---------- 4. Revelações ao rolar ---------- */
  var revelaveis = document.querySelectorAll("[data-revelar]");
  if ("IntersectionObserver" in window && !movimentoReduzido) {
    // Elementos que começam recortados (clip-path) não "intersectam" para o
    // observador; por isso observamos o elemento pai e revelamos o filho.
    var alvosPorObservado = new Map();
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          (alvosPorObservado.get(entrada.target) || []).forEach(function (alvo) {
            alvo.classList.add("visivel");
          });
          observador.unobserve(entrada.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    revelaveis.forEach(function (el) {
      var tipo = el.getAttribute("data-revelar");
      var observado = (tipo === "imagem" || tipo === "fio") ? el.parentElement : el;
      if (!alvosPorObservado.has(observado)) {
        alvosPorObservado.set(observado, []);
        observador.observe(observado);
      }
      alvosPorObservado.get(observado).push(el);
    });
  } else {
    revelaveis.forEach(function (el) { el.classList.add("visivel"); });
  }

  /* ---------- 5. Manifesto: palavras que acendem com a leitura ---------- */
  var manifesto = document.querySelector("[data-palavras]");
  var palavras = [];

  function dividirEmPalavras(no) {
    Array.prototype.slice.call(no.childNodes).forEach(function (filho) {
      if (filho.nodeType === 3) {
        var partes = filho.textContent.split(/(\s+)/);
        var fragmento = document.createDocumentFragment();
        partes.forEach(function (parte) {
          if (!parte) return;
          if (/^\s+$/.test(parte)) {
            fragmento.appendChild(document.createTextNode(parte));
          } else {
            var span = document.createElement("span");
            span.className = "palavra";
            span.textContent = parte;
            fragmento.appendChild(span);
          }
        });
        no.replaceChild(fragmento, filho);
      } else if (filho.nodeType === 1) {
        dividirEmPalavras(filho);
      }
    });
  }

  if (manifesto && !movimentoReduzido) {
    dividirEmPalavras(manifesto);
    palavras = manifesto.querySelectorAll(".palavra");
  }

  function atualizarManifesto() {
    if (!palavras.length) return;
    var caixa = manifesto.getBoundingClientRect();
    var vh = window.innerHeight;
    var progresso = (vh * 0.82 - caixa.top) / (caixa.height + vh * 0.25);
    progresso = Math.max(0, Math.min(1, progresso));
    var acesas = Math.round(progresso * palavras.length);
    for (var i = 0; i < palavras.length; i++) {
      palavras[i].classList.toggle("acesa", i < acesas);
    }
  }

  /* ---------- 6. Paralaxe suave ---------- */
  var paralaxes = movimentoReduzido ? [] : Array.prototype.slice.call(document.querySelectorAll("[data-paralaxe]"));

  function atualizarParalaxe() {
    var vh = window.innerHeight;
    paralaxes.forEach(function (el) {
      var pai = el.parentElement.getBoundingClientRect();
      if (pai.bottom < -100 || pai.top > vh + 100) return;
      var velocidade = parseFloat(el.getAttribute("data-paralaxe")) || 0.1;
      var centro = pai.top + pai.height / 2 - vh / 2;
      el.style.transform = "translate3d(0," + (-centro * velocidade).toFixed(2) + "px,0)";
    });
  }

  /* ---------- 7. Laço de rolagem ---------- */
  var agendado = false;
  function aoRolar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(function () {
      atualizarCabecalho();
      atualizarManifesto();
      atualizarParalaxe();
      agendado = false;
    });
  }
  window.addEventListener("scroll", aoRolar, { passive: true });
  window.addEventListener("resize", aoRolar);
  aoRolar();

  /* ---------- 8. Cursor que responde ao conteúdo ---------- */
  if (ponteiroFino && !movimentoReduzido) {
    var cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = '<span class="cursor__rotulo">ver</span>';
    corpo.appendChild(cursor);
    var rotulo = cursor.firstChild;

    var alvoX = -100, alvoY = -100, atualX = -100, atualY = -100;
    window.addEventListener("mousemove", function (e) {
      alvoX = e.clientX;
      alvoY = e.clientY;
      cursor.classList.add("ativo");
    }, { passive: true });
    document.addEventListener("mouseleave", function () { cursor.classList.remove("ativo"); });

    document.addEventListener("mouseover", function (e) {
      var comRotulo = e.target.closest("[data-cursor]");
      var link = e.target.closest("a, button, label, summary");
      cursor.classList.toggle("ver", !!comRotulo);
      cursor.classList.toggle("link", !comRotulo && !!link);
      if (comRotulo) rotulo.textContent = comRotulo.getAttribute("data-cursor");
    });

    (function seguir() {
      atualX += (alvoX - atualX) * 0.18;
      atualY += (alvoY - atualY) * 0.18;
      cursor.style.transform = "translate3d(" + atualX.toFixed(1) + "px," + atualY.toFixed(1) + "px,0)";
      requestAnimationFrame(seguir);
    })();
  }

  /* ---------- 9. Índice de criações com prévia flutuante ---------- */
  var indice = document.querySelector(".indice");
  if (indice && ponteiroFino && !movimentoReduzido) {
    var previa = document.createElement("div");
    previa.className = "previa";
    previa.setAttribute("aria-hidden", "true");
    var imagemPrevia = document.createElement("img");
    imagemPrevia.alt = "";
    previa.appendChild(imagemPrevia);
    corpo.appendChild(previa);

    var pX = 0, pY = 0, pAlvoX = 0, pAlvoY = 0, pAtiva = false;
    indice.querySelectorAll("a[data-previa]").forEach(function (link) {
      link.addEventListener("mouseenter", function () {
        imagemPrevia.src = link.getAttribute("data-previa");
        previa.classList.add("ativa");
        pAtiva = true;
      });
      link.addEventListener("mouseleave", function () {
        previa.classList.remove("ativa");
        pAtiva = false;
      });
    });
    indice.addEventListener("mousemove", function (e) {
      pAlvoX = e.clientX;
      pAlvoY = e.clientY;
    });
    (function moverPrevia() {
      pX += (pAlvoX - pX) * 0.12;
      pY += (pAlvoY - pY) * 0.12;
      previa.style.transform = "translate(" + (pX + 40).toFixed(1) + "px," + pY.toFixed(1) + "px) translate(0,-50%) scale(" + (pAtiva ? 1 : 0.86) + ")";
      requestAnimationFrame(moverPrevia);
    })();
  }

  /* ---------- 10. Matéria: acordeão acessível ---------- */
  document.querySelectorAll(".materia__botao").forEach(function (botao) {
    botao.addEventListener("click", function () {
      var item = botao.closest(".materia__item");
      var estava = item.classList.contains("aberto");
      item.parentElement.querySelectorAll(".materia__item").forEach(function (outro) {
        outro.classList.remove("aberto");
        outro.querySelector(".materia__botao").setAttribute("aria-pressed", "false");
      });
      if (!estava) {
        item.classList.add("aberto");
        botao.setAttribute("aria-pressed", "true");
      }
    });
  });

  /* ---------- 11. Formulário (conceitual: nada é enviado) ---------- */
  var formulario = document.querySelector(".formulario");
  if (formulario) {
    formulario.addEventListener("submit", function (e) {
      e.preventDefault();
      var valido = true;
      formulario.querySelectorAll("[required]").forEach(function (campo) {
        var erro = document.getElementById(campo.getAttribute("aria-describedby"));
        var mensagem = "";
        if (!campo.value.trim()) {
          mensagem = "Este campo é importante para a gente.";
        } else if (campo.type === "email" && !campo.checkValidity()) {
          mensagem = "Confira o e-mail, por favor.";
        }
        campo.setAttribute("aria-invalid", mensagem ? "true" : "false");
        if (erro) erro.textContent = mensagem;
        if (mensagem && valido) { campo.focus(); valido = false; }
      });
      if (!valido) return;

      var nome = formulario.querySelector("#nome").value.trim().split(/\s+/)[0];
      var agradecimento = document.querySelector(".agradecimento");
      agradecimento.querySelector("[data-nome]").textContent = nome;
      formulario.hidden = true;
      agradecimento.classList.add("visivel");
      agradecimento.setAttribute("tabindex", "-1");
      agradecimento.focus();
    });

    var novaMensagem = document.querySelector("[data-nova-mensagem]");
    if (novaMensagem) {
      novaMensagem.addEventListener("click", function () {
        formulario.reset();
        formulario.hidden = false;
        document.querySelector(".agradecimento").classList.remove("visivel");
        formulario.querySelector("input").focus();
      });
    }
  }

  /* ---------- 12. Ano no rodapé ---------- */
  document.querySelectorAll("[data-ano]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Início ---------- */
  var iniciou = false;
  function iniciar() {
    if (iniciou) return;
    iniciou = true;
    iniciarEntrada();
  }
  if (document.readyState === "complete") {
    iniciar();
  } else {
    window.addEventListener("load", iniciar);
    // segurança: se alguma imagem demorar, a entrada não fica presa
    setTimeout(iniciar, 3000);
  }
})();
