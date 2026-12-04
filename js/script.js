(() => {
  "use strict";

  const raiz = document.documentElement;
  const corpo = document.body;
  const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ponteiroFino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const iniciarEntrada = () => requestAnimationFrame(() => raiz.classList.add("carregado"));
  if (document.readyState === "complete") {
    iniciarEntrada();
  } else {
    window.addEventListener("load", iniciarEntrada, { once: true });
    setTimeout(iniciarEntrada, 3000);
  }

  const cabecalho = document.querySelector(".cabecalho");
  let ultimoY = window.scrollY;

  function atualizarCabecalho() {
    if (!cabecalho) return;
    const y = window.scrollY;
    if (!corpo.classList.contains("menu-aberto")) {
      cabecalho.classList.toggle("oculto", y > ultimoY && y > 320);
    }
    ultimoY = y;
  }

  const botaoMenu = document.querySelector(".menu-botao");
  const navegacao = document.getElementById("navegacao");

  if (botaoMenu && navegacao) {
    const textoBotao = botaoMenu.querySelector(".menu-botao__texto");

    const definirMenu = (aberto) => {
      corpo.classList.toggle("menu-aberto", aberto);
      botaoMenu.setAttribute("aria-expanded", String(aberto));
      textoBotao.textContent = aberto ? "Fechar" : "Menu";
    };

    botaoMenu.addEventListener("click", () => {
      const aberto = !corpo.classList.contains("menu-aberto");
      definirMenu(aberto);
      if (aberto) {
        cabecalho.classList.remove("oculto");
        const primeiro = navegacao.querySelector("a");
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 350);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && corpo.classList.contains("menu-aberto")) {
        definirMenu(false);
        botaoMenu.focus();
      }
    });

    window.matchMedia("(min-width: 821px)").addEventListener("change", (e) => {
      if (e.matches) definirMenu(false);
    });
  }

  const revelaveis = document.querySelectorAll("[data-revelar]");
  if ("IntersectionObserver" in window && !movimentoReduzido) {
    const alvosPorObservado = new Map();
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        alvosPorObservado.get(entrada.target).forEach((alvo) => alvo.classList.add("visivel"));
        observador.unobserve(entrada.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });

    revelaveis.forEach((el) => {
      const tipo = el.getAttribute("data-revelar");
      const observado = tipo === "imagem" || tipo === "fio" ? el.parentElement : el;
      if (!alvosPorObservado.has(observado)) {
        alvosPorObservado.set(observado, []);
        observador.observe(observado);
      }
      alvosPorObservado.get(observado).push(el);
    });
  } else {
    revelaveis.forEach((el) => el.classList.add("visivel"));
  }

  const paralaxes = movimentoReduzido ? [] : [...document.querySelectorAll("[data-paralaxe]")];

  function atualizarParalaxe() {
    const vh = window.innerHeight;
    paralaxes.forEach((el) => {
      const pai = el.parentElement.getBoundingClientRect();
      if (pai.bottom < -100 || pai.top > vh + 100) return;
      const velocidade = parseFloat(el.getAttribute("data-paralaxe")) || 0.1;
      const centro = pai.top + pai.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(-centro * velocidade).toFixed(2)}px, 0)`;
    });
  }

  let agendado = false;
  function aoRolar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => {
      atualizarCabecalho();
      atualizarParalaxe();
      agendado = false;
    });
  }
  window.addEventListener("scroll", aoRolar, { passive: true });
  window.addEventListener("resize", aoRolar);
  aoRolar();

  function criarSeguidor(inercia, desenhar) {
    const estado = { x: -100, y: -100, alvoX: -100, alvoY: -100 };
    let rodando = false;

    function passo() {
      estado.x += (estado.alvoX - estado.x) * inercia;
      estado.y += (estado.alvoY - estado.y) * inercia;
      desenhar(estado.x, estado.y);
      const parado = Math.abs(estado.alvoX - estado.x) < 0.1 && Math.abs(estado.alvoY - estado.y) < 0.1;
      if (parado) rodando = false;
      else requestAnimationFrame(passo);
    }

    return {
      mover(x, y) {
        estado.alvoX = x;
        estado.alvoY = y;
        this.redesenhar();
      },
      redesenhar() {
        if (rodando) return;
        rodando = true;
        requestAnimationFrame(passo);
      },
    };
  }

  if (ponteiroFino && !movimentoReduzido) {
    const cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = '<span class="cursor__rotulo">ver</span>';
    corpo.appendChild(cursor);
    const rotulo = cursor.firstChild;

    const seguidor = criarSeguidor(0.18, (x, y) => {
      cursor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });

    window.addEventListener("mousemove", (e) => {
      seguidor.mover(e.clientX, e.clientY);
      cursor.classList.add("ativo");
    }, { passive: true });
    document.addEventListener("mouseleave", () => cursor.classList.remove("ativo"));

    document.addEventListener("mouseover", (e) => {
      const comRotulo = e.target.closest("[data-cursor]");
      const link = e.target.closest("a, button, label, summary");
      cursor.classList.toggle("ver", !!comRotulo);
      cursor.classList.toggle("link", !comRotulo && !!link);
      if (comRotulo) rotulo.textContent = comRotulo.getAttribute("data-cursor");
    });
  }

  const indice = document.querySelector(".indice");
  if (indice && ponteiroFino && !movimentoReduzido) {
    const previa = document.createElement("div");
    previa.className = "previa";
    previa.setAttribute("aria-hidden", "true");
    const imagemPrevia = document.createElement("img");
    imagemPrevia.alt = "";
    previa.appendChild(imagemPrevia);
    corpo.appendChild(previa);

    let ativa = false;
    const seguidor = criarSeguidor(0.12, (x, y) => {
      previa.style.transform = `translate(${(x + 40).toFixed(1)}px, ${y.toFixed(1)}px) translate(0, -50%) scale(${ativa ? 1 : 0.86})`;
    });

    const definirAtiva = (valor) => {
      ativa = valor;
      previa.classList.toggle("ativa", valor);
      seguidor.redesenhar();
    };

    indice.querySelectorAll("a[data-previa]").forEach((link) => {
      link.addEventListener("mouseenter", () => {
        imagemPrevia.src = link.getAttribute("data-previa");
        definirAtiva(true);
      });
      link.addEventListener("mouseleave", () => definirAtiva(false));
    });
    indice.addEventListener("mousemove", (e) => seguidor.mover(e.clientX, e.clientY));
  }

  document.querySelectorAll(".materia__botao").forEach((botao) => {
    botao.addEventListener("click", () => {
      const item = botao.closest(".materia__item");
      const estava = item.classList.contains("aberto");
      item.parentElement.querySelectorAll(".materia__item").forEach((outro) => {
        outro.classList.remove("aberto");
        outro.querySelector(".materia__botao").setAttribute("aria-pressed", "false");
      });
      if (!estava) {
        item.classList.add("aberto");
        botao.setAttribute("aria-pressed", "true");
      }
    });
  });

  const formulario = document.querySelector(".formulario");
  const agradecimento = document.querySelector(".agradecimento");
  const telefone = document.querySelector("#telefone");

  function formatarTelefone(valor) {
    const d = valor.replace(/[^0-9]/g, "").slice(0, 11);
    if (d.length === 0) return "";
    if (d.length <= 2) return "(" + d;
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  if (telefone) {
    telefone.addEventListener("input", () => {
      telefone.value = formatarTelefone(telefone.value);
    });
  }

  if (formulario && agradecimento) {
    formulario.addEventListener("submit", (e) => {
      e.preventDefault();
      let valido = true;
      formulario.querySelectorAll("[required]").forEach((campo) => {
        const erro = document.getElementById(campo.getAttribute("aria-describedby"));
        let mensagem = "";
        if (!campo.value.trim()) {
          mensagem = "Este campo é importante para a gente.";
        } else if (campo.type === "email" && !campo.checkValidity()) {
          mensagem = "Confira o e-mail, por favor.";
        }
        campo.setAttribute("aria-invalid", mensagem ? "true" : "false");
        if (erro) erro.textContent = mensagem;
        if (mensagem && valido) {
          campo.focus();
          valido = false;
        }
      });
      if (telefone) {
        const digitos = telefone.value.replace(/[^0-9]/g, "").length;
        const erroTelefone = document.getElementById("erro-telefone");
        const mensagemTelefone = digitos && digitos < 10 ? "Confira o telefone com DDD, por favor." : "";
        telefone.setAttribute("aria-invalid", mensagemTelefone ? "true" : "false");
        if (erroTelefone) erroTelefone.textContent = mensagemTelefone;
        if (mensagemTelefone && valido) {
          telefone.focus();
          valido = false;
        }
      }
      if (!valido) return;

      const nome = formulario.querySelector("#nome").value.trim().split(/\s+/)[0];
      agradecimento.querySelector("[data-nome]").textContent = nome;
      formulario.hidden = true;
      agradecimento.classList.add("visivel");
      agradecimento.setAttribute("tabindex", "-1");
      agradecimento.focus();
    });

    const novaMensagem = agradecimento.querySelector("[data-nova-mensagem]");
    if (novaMensagem) {
      novaMensagem.addEventListener("click", () => {
        formulario.reset();
        formulario.hidden = false;
        agradecimento.classList.remove("visivel");
        formulario.querySelector("input").focus();
      });
    }
  }

  const ano = String(new Date().getFullYear());
  document.querySelectorAll("[data-ano]").forEach((el) => {
    el.textContent = ano;
  });
})();
