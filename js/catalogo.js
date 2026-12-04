(() => {
  "use strict";

  const grade = document.getElementById("vitrine-grade");
  const dialogo = document.getElementById("detalhe");
  if (!grade || !dialogo) return;

  const produtos = window.KELLE_PRODUTOS || [];
  const raiz = document.documentElement;
  const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ROTULOS = {
    bolsas: "Bolsa",
    roupas: "Roupa",
    amigurumis: "Amigurumi",
    pelucia: "Amigurumi · Pelúcia",
    chaveiro: "Amigurumi · Chaveiro",
  };
  const rotuloDe = (produto) => ROTULOS[produto.subcategoria] || ROTULOS[produto.categoria] || "";
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const emLista = (valor) => (Array.isArray(valor) ? valor : [valor]);
  const semAcentos = (texto) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const paraChave = (texto) => semAcentos(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");


  const ESCOPOS = { moda: "Bolsas e roupas", amigurumi: "Amigurumis" };
  const escopoDe = (produto) => (produto.categoria === "amigurumis" ? "amigurumi" : "moda");
  const { temSeletorDeCor, podeEncomendar, endereco: enderecoDaEncomenda } = window.KelleEncomenda;

  const estadoDaCor = (cor) => (cor.disponivel === true ? "disponivel" : cor.disponivel === false ? "indisponivel" : "confirmar");
  const TEXTO_ESTADO = {
    disponivel: "disponível",
    confirmar: "disponibilidade a confirmar",
    indisponivel: "indisponível",
  };

  function pintarBolinha(elemento, hex) {
    const [cor1, cor2] = emLista(hex);
    elemento.style.setProperty("--cor", cor1);
    elemento.style.setProperty("--cor2", cor2 || cor1);
  }

  const hexParaRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rgbParaHex = (rgb) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

  function posicaoNaPaleta(hex) {
    const [r, g, b] = hexParaRgb(hex).map((v) => v / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const luz = (max + min) / 2;
    const d = max - min;
    const saturacao = d === 0 ? 0 : d / (1 - Math.abs(2 * luz - 1));
    if (saturacao < 0.22 || luz < 0.16 || luz > 0.9) return [0, -luz];
    let matiz = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    matiz = (matiz * 60 + 360 + 20) % 360;
    return [1, matiz];
  }

  const familias = new Map();
  const chavesDoProduto = new Map();

  produtos.forEach((produto) => {
    const escopo = escopoDe(produto);
    const chaves = new Set();
    (produto.cores || []).forEach((cor) => {
      const tons = emLista(cor.hex);
      const grupos = emLista(cor.familia || cor.nome);
      grupos.forEach((grupo, i) => {
        const chave = `${escopo}-${paraChave(grupo)}`;
        if (!familias.has(chave)) familias.set(chave, { chave, nome: grupo, escopo, membros: [] });
        familias.get(chave).membros.push({ produto, cor, hex: tons[i] || tons[0] });
        if (cor.disponivel !== false) chaves.add(chave);
      });
    });
    chavesDoProduto.set(produto.id, chaves);
  });

  familias.forEach((familia) => {
    const tons = familia.membros.map((m) => hexParaRgb(m.hex));
    familia.hex = rgbParaHex([0, 1, 2].map((c) => tons.reduce((soma, t) => soma + t[c], 0) / tons.length));
    familia.posicao = posicaoNaPaleta(familia.hex);
  });


  function fontesDe(imagem) {
    const escala = Math.min(1, 800 / Math.max(imagem.largura, imagem.altura));
    const largura800 = Math.round(imagem.largura * escala);
    const src = `${imagem.arquivo}-800.jpg`;
    const srcset = escala < 1
      ? `${src} ${largura800}w, ${imagem.arquivo}-1600.jpg ${imagem.largura}w`
      : `${src} ${largura800}w`;
    return { src, srcset };
  }

  function acompanharCarregamento(moldura, img) {
    moldura.classList.add("carregando");
    const pronto = () => moldura.classList.remove("carregando");
    if (img.complete && img.naturalWidth) pronto();
    else {
      img.addEventListener("load", pronto, { once: true });
      img.addEventListener("error", pronto, { once: true });
    }
  }

  function aplicarImagem(img, imagem, sizes) {
    const { src, srcset } = fontesDe(imagem);
    img.sizes = sizes;
    img.srcset = srcset;
    img.src = src;
    img.width = imagem.largura;
    img.height = imagem.altura;
    img.alt = imagem.alt;
  }


  const TAMANHO_CARD = "(min-width: 1700px) 18vw, (min-width: 1100px) 24vw, (min-width: 700px) 32vw, 48vw";

  function criarCard(produto) {
    const capa = produto.imagens[0];
    const item = document.createElement("li");
    item.className = "peca";
    item.dataset.id = produto.id;

    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "peca__botao";
    botao.setAttribute("aria-haspopup", "dialog");
    botao.setAttribute("aria-controls", "detalhe");
    botao.dataset.cursor = "ver";

    const moldura = document.createElement("span");
    moldura.className = "moldura peca__foto";
    const img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    aplicarImagem(img, capa, TAMANHO_CARD);
    if (capa.foco) img.style.objectPosition = capa.foco;
    moldura.appendChild(img);
    acompanharCarregamento(moldura, img);

    if (produto.imagens.length > 1) {
      const selo = document.createElement("span");
      selo.className = "peca__selo";
      selo.setAttribute("aria-hidden", "true");
      selo.textContent = plural(produto.imagens.length, "foto", "fotos");
      moldura.appendChild(selo);
    }

    const info = document.createElement("span");
    info.className = "peca__info";
    info.innerHTML =
      '<span class="peca__tipo"></span><span class="peca__nome"></span><span class="peca__chamada"></span>' +
      '<span class="peca__ver">Ver detalhes<span class="visualmente-oculto"></span> <span class="seta" aria-hidden="true">→</span></span>';
    info.querySelector(".peca__tipo").textContent = rotuloDe(produto);
    info.querySelector(".peca__nome").textContent = produto.nome;
    info.querySelector(".peca__chamada").textContent = produto.chamada;
    if (produto.imagens.length > 1) {
      info.querySelector(".peca__ver .visualmente-oculto").textContent = ` (${plural(produto.imagens.length, "foto", "fotos")})`;
    }

    botao.append(moldura, info);
    botao.addEventListener("click", () => abrirDetalhe(produto, { origem: botao }));
    item.appendChild(botao);
    return item;
  }

  const cards = new Map();
  grade.replaceChildren(...produtos.map((produto) => {
    const card = criarCard(produto);
    cards.set(produto.id, card);
    return card;
  }));
  grade.removeAttribute("aria-busy");


  const botoesCategoria = [...document.querySelectorAll("[data-categoria]")];
  const botoesSubcategoria = [...document.querySelectorAll("[data-subcategoria]")];
  const botaoAmigurumis = botoesCategoria.find((b) => b.dataset.categoria === "amigurumis");
  const painelSubcategoria = document.getElementById("filtros-tipo");
  const contagem = document.querySelector("[data-contagem]");
  const vazio = document.querySelector("[data-vazio]");
  const campoBusca = document.querySelector("[data-busca]");
  const campoOrdem = document.querySelector("[data-ordem]");
  const botaoLimpar = document.querySelector("[data-limpar-filtros]");

  const CATEGORIAS = ["bolsas", "roupas", "amigurumis"];
  const SUBCATEGORIAS = ["pelucia", "chaveiro"];
  const ORDENS = ["az", "za"];

  const parametros = new URLSearchParams(location.search);
  const estado = {
    categoria: CATEGORIAS.includes(parametros.get("categoria")) ? parametros.get("categoria") : "",
    subcategoria: SUBCATEGORIAS.includes(parametros.get("subcategoria")) ? parametros.get("subcategoria") : "",
    busca: parametros.get("busca") || "",
    cores: new Set((parametros.get("cores") || "").split(",").filter((c) => familias.has(c))),
    ordem: ORDENS.includes(parametros.get("ordem")) ? parametros.get("ordem") : "",
  };
  if (estado.categoria !== "amigurumis") estado.subcategoria = "";
  campoBusca.value = estado.busca;
  campoOrdem.value = estado.ordem;

  const naSecao = (produto) =>
    (!estado.categoria || produto.categoria === estado.categoria) &&
    (!estado.subcategoria || produto.subcategoria === estado.subcategoria);

  const naBusca = (produto) => {
    const termo = semAcentos(estado.busca.trim());
    return !termo || semAcentos(produto.nome).includes(termo);
  };

  const nasCores = (produto) =>
    estado.cores.size === 0 || [...chavesDoProduto.get(produto.id)].some((chave) => estado.cores.has(chave));

  const combina = (produto) => naSecao(produto) && naBusca(produto) && nasCores(produto);

  function ordenados() {
    if (!estado.ordem) return produtos;
    const sentido = estado.ordem === "za" ? -1 : 1;
    return [...produtos].sort((a, b) => sentido * a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
  }

  function familiasDaSecao() {
    const resultado = [];
    familias.forEach((familia) => {
      const membros = familia.membros.filter((m) => naSecao(m.produto));
      if (!membros.length) return;
      const estados = membros.map((m) => estadoDaCor(m.cor));
      const situacao = estados.includes("disponivel") ? "disponivel"
        : estados.every((e) => e === "indisponivel") ? "indisponivel" : "confirmar";
      resultado.push({ ...familia, situacao, pecas: new Set(membros.map((m) => m.produto.id)).size });
    });
    return resultado.sort((a, b) => a.posicao[0] - b.posicao[0] || a.posicao[1] - b.posicao[1]);
  }

  function podarCores() {
    const validas = new Set(familiasDaSecao().filter((f) => f.situacao !== "indisponivel").map((f) => f.chave));
    estado.cores.forEach((chave) => { if (!validas.has(chave)) estado.cores.delete(chave); });
  }

  const temFiltroExtra = () =>
    Boolean(estado.busca.trim() || estado.cores.size || estado.ordem || estado.subcategoria);

  function salvarNaUrl() {
    const url = new URL(location.href);
    url.search = "";
    if (estado.categoria) url.searchParams.set("categoria", estado.categoria);
    if (estado.subcategoria) url.searchParams.set("subcategoria", estado.subcategoria);
    if (estado.busca.trim()) url.searchParams.set("busca", estado.busca.trim());
    if (estado.cores.size) url.searchParams.set("cores", [...estado.cores].join(","));
    if (estado.ordem) url.searchParams.set("ordem", estado.ordem);
    history.replaceState(history.state, "", url);
  }

  function atualizarBotoes() {
    botoesCategoria.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.categoria === estado.categoria)));
    botoesSubcategoria.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.subcategoria === estado.subcategoria)));

    const amigurumisAberto = estado.categoria === "amigurumis";
    painelSubcategoria.classList.toggle("aberto", amigurumisAberto);
    painelSubcategoria.inert = !amigurumisAberto;
    botaoAmigurumis.setAttribute("aria-expanded", String(amigurumisAberto));
    botaoLimpar.hidden = !temFiltroExtra();
  }

  function aplicarFiltro() {
    const ordem = ordenados();
    const atual = [...grade.children].map((li) => li.dataset.id).join();
    if (atual !== ordem.map((p) => p.id).join()) ordem.forEach((p) => grade.appendChild(cards.get(p.id)));

    let visiveis = 0;
    ordem.forEach((produto) => {
      const card = cards.get(produto.id);
      const visivel = combina(produto);
      card.hidden = !visivel;
      if (visivel) card.style.setProperty("--i", String(Math.min(visiveis++, 12)));
    });
    contagem.textContent = plural(visiveis, "peça", "peças");
    vazio.hidden = visiveis > 0;
    desenharPaleta();
  }

  let trocaPendente = 0;
  function trocarFiltro({ animar = true } = {}) {
    atualizarBotoes();
    salvarNaUrl();
    desenharPaleta();
    if (!animar || movimentoReduzido) {
      clearTimeout(trocaPendente);
      grade.classList.remove("trocando");
      aplicarFiltro();
      return;
    }
    clearTimeout(trocaPendente);
    grade.classList.add("trocando");
    trocaPendente = setTimeout(() => {
      aplicarFiltro();
      grade.classList.remove("entrando");
      void grade.offsetWidth;
      grade.classList.remove("trocando");
      grade.classList.add("entrando");
    }, 260);
  }

  function limparFiltros() {
    estado.subcategoria = "";
    estado.busca = "";
    estado.cores.clear();
    estado.ordem = "";
    campoBusca.value = "";
    campoOrdem.value = "";
    trocarFiltro();
  }

  botoesCategoria.forEach((botao) => {
    botao.addEventListener("click", () => {
      const escolhida = botao.dataset.categoria;
      estado.categoria = escolhida === estado.categoria ? "" : escolhida;
      estado.subcategoria = "";
      podarCores();
      trocarFiltro();
    });
  });

  botoesSubcategoria.forEach((botao) => {
    botao.addEventListener("click", () => {
      if (botao.dataset.subcategoria === estado.subcategoria) return;
      estado.subcategoria = botao.dataset.subcategoria;
      podarCores();
      trocarFiltro();
    });
  });

  campoBusca.addEventListener("input", () => {
    estado.busca = campoBusca.value;
    trocarFiltro({ animar: false });
  });

  campoOrdem.addEventListener("change", () => {
    estado.ordem = campoOrdem.value;
    trocarFiltro();
  });

  botaoLimpar.addEventListener("click", () => {
    limparFiltros();
    campoBusca.focus();
  });
  document.querySelector("[data-limpar]")?.addEventListener("click", limparFiltros);


  const botaoPaleta = document.querySelector("[data-abrir-paleta]");
  const paleta = document.querySelector("[data-paleta]");
  const gruposPaleta = paleta.querySelector("[data-paleta-grupos]");
  const amostras = botaoPaleta.querySelector("[data-amostras]");

  function criarBolinha(hex, situacao) {
    const bolinha = document.createElement("span");
    bolinha.className = "bolinha";
    bolinha.dataset.estado = situacao;
    bolinha.setAttribute("aria-hidden", "true");
    pintarBolinha(bolinha, hex);
    return bolinha;
  }

  function desenharPaleta() {
    const focada = paleta.contains(document.activeElement) ? document.activeElement.dataset.chave : null;
    const lista = familiasDaSecao();
    const escopos = Object.keys(ESCOPOS).filter((escopo) => lista.some((f) => f.escopo === escopo));

    gruposPaleta.replaceChildren(...escopos.map((escopo) => {
      const grupo = document.createElement("div");
      grupo.className = "paleta__grupo";
      const titulo = document.createElement("p");
      titulo.className = "paleta__titulo";
      titulo.textContent = ESCOPOS[escopo];
      const itens = document.createElement("div");
      itens.className = "paleta__cores";

      lista.filter((f) => f.escopo === escopo).forEach((familia) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "cor-filtro";
        botao.dataset.chave = familia.chave;
        botao.setAttribute("aria-pressed", String(estado.cores.has(familia.chave)));
        botao.title = `${familia.nome} — ${TEXTO_ESTADO[familia.situacao]} · ${plural(familia.pecas, "peça", "peças")}`;
        if (familia.situacao === "indisponivel") botao.disabled = true;

        const nome = document.createElement("span");
        nome.className = "cor-filtro__nome";
        nome.textContent = familia.nome;
        const descricao = document.createElement("span");
        descricao.className = "visualmente-oculto";
        descricao.textContent = `, ${TEXTO_ESTADO[familia.situacao]}`;

        botao.append(criarBolinha(familia.hex, familia.situacao), nome, descricao);
        botao.addEventListener("click", () => {
          if (estado.cores.has(familia.chave)) estado.cores.delete(familia.chave);
          else estado.cores.add(familia.chave);
          trocarFiltro();
        });
        itens.appendChild(botao);
      });

      titulo.hidden = escopos.length < 2;
      grupo.append(titulo, itens);
      return grupo;
    }));

    if (focada) gruposPaleta.querySelector(`[data-chave="${focada}"]`)?.focus();

    const escolhidas = [...estado.cores].map((chave) => familias.get(chave));
    amostras.replaceChildren(...escolhidas.slice(0, 4).map((f) => criarBolinha(f.hex, "disponivel")));
    if (escolhidas.length > 4) {
      const extra = document.createElement("span");
      extra.className = "ferramenta__extra";
      extra.textContent = `+${escolhidas.length - 4}`;
      amostras.appendChild(extra);
    }
    botaoPaleta.classList.toggle("ativo", escolhidas.length > 0);
    botaoPaleta.setAttribute("aria-label", escolhidas.length
      ? `Cores: ${escolhidas.map((f) => f.nome).join(", ")}`
      : "Cores");
  }

  function definirPaleta(aberta, { devolverFoco = false } = {}) {
    paleta.hidden = !aberta;
    botaoPaleta.setAttribute("aria-expanded", String(aberta));
    if (aberta) paleta.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
    else if (devolverFoco) botaoPaleta.focus();
  }

  botaoPaleta.addEventListener("click", () => definirPaleta(paleta.hidden));
  paleta.querySelector("[data-limpar-cores]").addEventListener("click", () => {
    estado.cores.clear();
    trocarFiltro();
  });
  document.addEventListener("click", (e) => {
    if (!paleta.hidden && !e.target.closest(".seletor-cores")) definirPaleta(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !paleta.hidden && !dialogo.open) definirPaleta(false, { devolverFoco: true });
  });
  document.querySelector(".seletor-cores").addEventListener("focusout", (e) => {
    if (!paleta.hidden && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) definirPaleta(false);
  });

  podarCores();
  atualizarBotoes();
  aplicarFiltro();
  if (!movimentoReduzido) grade.classList.add("entrando");


  const palco = dialogo.querySelector("[data-palco]");
  const imagemPrincipal = dialogo.querySelector("[data-imagem]");
  const botaoAnterior = dialogo.querySelector("[data-anterior]");
  const botaoProxima = dialogo.querySelector("[data-proxima]");
  const contador = dialogo.querySelector("[data-contador]");
  const miniaturas = dialogo.querySelector("[data-miniaturas]");
  const campoRotulo = dialogo.querySelector("[data-rotulo]");
  const campoNome = dialogo.querySelector("[data-nome]");
  const campoDescricao = dialogo.querySelector("[data-descricao]");
  const campoFicha = dialogo.querySelector("[data-ficha]");
  const blocoCores = dialogo.querySelector("[data-cores-peca]");
  const listaCores = dialogo.querySelector("[data-cor-lista]");
  const nomeCor = dialogo.querySelector("[data-cor-nome]");
  const situacaoCor = dialogo.querySelector("[data-cor-status]");
  const botaoEncomendar = dialogo.querySelector("[data-encomendar]");
  const dicaEncomenda = dialogo.querySelector("[data-encomenda-dica]");
  const TAMANHO_DETALHE = "(max-width: 820px) 100vw, 55vw";

  const STATUS_DA_COR = {
    disponivel: "Cor disponível.",
    confirmar: "Disponibilidade desta cor a confirmar com o ateliê.",
    indisponivel: "Cor indisponível no momento.",
  };

  const galeria = { produto: null, indice: 0, cor: null };
  let origemFoco = null;
  let entradaNoHistorico = false;

  function mostrarFoto(indice) {
    const imagens = galeria.produto.imagens;
    galeria.indice = (indice + imagens.length) % imagens.length;
    const imagem = imagens[galeria.indice];

    aplicarImagem(imagemPrincipal, imagem, TAMANHO_DETALHE);
    acompanharCarregamento(palco, imagemPrincipal);

    contador.textContent = imagens.length > 1 ? `${galeria.indice + 1} / ${imagens.length}` : "";
    miniaturas.querySelectorAll("button").forEach((botao, i) => {
      if (i === galeria.indice) botao.setAttribute("aria-current", "true");
      else botao.removeAttribute("aria-current");
    });
  }

  function montarMiniaturas(produto) {
    const variasFotos = produto.imagens.length > 1;
    palco.classList.toggle("detalhe__palco--unica", !variasFotos);
    miniaturas.hidden = !variasFotos;
    miniaturas.replaceChildren();
    if (!variasFotos) return;

    produto.imagens.forEach((imagem, i) => {
      const item = document.createElement("li");
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "detalhe__miniatura";
      botao.setAttribute("aria-label", `Ver foto ${i + 1} de ${produto.imagens.length}`);
      const img = document.createElement("img");
      img.src = `${imagem.arquivo}-800.jpg`;
      img.alt = "";
      img.loading = "lazy";
      botao.appendChild(img);
      botao.addEventListener("click", () => mostrarFoto(i));
      item.appendChild(botao);
      miniaturas.appendChild(item);
    });
  }


  function atualizarEncomenda() {
    const produto = galeria.produto;
    const precisaDeCor = temSeletorDeCor(produto);
    const pronto = !precisaDeCor || podeEncomendar(galeria.cor);

    if (pronto) {
      botaoEncomendar.href = enderecoDaEncomenda(produto, precisaDeCor ? galeria.cor : null);
      botaoEncomendar.removeAttribute("aria-disabled");
      dicaEncomenda.hidden = true;
    } else {
      botaoEncomendar.removeAttribute("href");
      botaoEncomendar.setAttribute("aria-disabled", "true");
      dicaEncomenda.textContent = "Escolha uma cor para encomendar.";
      dicaEncomenda.hidden = false;
    }
  }

  botaoEncomendar.addEventListener("click", (e) => {
    if (botaoEncomendar.getAttribute("aria-disabled") !== "true") return;
    e.preventDefault();
    blocoCores.classList.remove("pedindo-cor");
    void blocoCores.offsetWidth;
    blocoCores.classList.add("pedindo-cor");
    listaCores.querySelector("[tabindex='0']")?.focus();
  });

  function escolherCor(indice, { trocarFoto = true } = {}) {
    const cor = galeria.produto.cores[indice];
    const situacao = estadoDaCor(cor);
    if (situacao === "indisponivel") return;

    galeria.cor = cor;
    listaCores.querySelectorAll("[role=radio]").forEach((botao, i) => {
      botao.setAttribute("aria-checked", String(i === indice));
      botao.tabIndex = i === indice ? 0 : -1;
    });
    nomeCor.textContent = cor.nome;
    nomeCor.classList.remove("cores-peca__vazio");
    situacaoCor.textContent = STATUS_DA_COR[situacao];
    situacaoCor.dataset.estado = situacao;
    blocoCores.classList.remove("pedindo-cor");
    atualizarEncomenda();

    if (trocarFoto && cor.imagem) {
      const foto = galeria.produto.imagens.findIndex((imagem) => imagem.arquivo === cor.imagem);
      if (foto >= 0 && foto !== galeria.indice) mostrarFoto(foto);
    }
  }

  function montarCores(produto) {
    galeria.cor = null;
    blocoCores.classList.remove("pedindo-cor");
    blocoCores.hidden = !temSeletorDeCor(produto);
    listaCores.replaceChildren();
    if (blocoCores.hidden) return;

    produto.cores.forEach((cor, i) => {
      const situacao = estadoDaCor(cor);
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "cor-peca";
      botao.setAttribute("role", "radio");
      botao.setAttribute("aria-label", `${cor.nome}, ${TEXTO_ESTADO[situacao]}`);
      botao.title = `${cor.nome} — ${TEXTO_ESTADO[situacao]}`;
      if (situacao === "indisponivel") botao.setAttribute("aria-disabled", "true");
      botao.appendChild(criarBolinha(cor.hex, situacao));
      botao.setAttribute("aria-checked", "false");
      botao.tabIndex = -1;
      botao.addEventListener("click", () => escolherCor(i));
      listaCores.appendChild(botao);
    });

    const primeiraLivre = produto.cores.findIndex((cor) => estadoDaCor(cor) !== "indisponivel");
    if (primeiraLivre >= 0) listaCores.children[primeiraLivre].tabIndex = 0;
    nomeCor.textContent = "escolha uma cor";
    nomeCor.classList.add("cores-peca__vazio");
    situacaoCor.textContent = "";
    delete situacaoCor.dataset.estado;
  }

  listaCores.addEventListener("keydown", (e) => {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    e.stopPropagation();
    const botoes = [...listaCores.querySelectorAll("[role=radio]")];
    const livres = botoes.filter((b) => b.getAttribute("aria-disabled") !== "true");
    if (livres.length < 2) return;
    const atual = livres.indexOf(document.activeElement);
    const proximo = livres[(atual + passo + livres.length) % livres.length];
    escolherCor(botoes.indexOf(proximo));
    proximo.focus();
  });

  function preencherDetalhe(produto) {
    galeria.produto = produto;
    campoRotulo.textContent = rotuloDe(produto);
    campoNome.textContent = produto.nome;

    campoDescricao.replaceChildren(...produto.descricao.map((texto) => {
      const p = document.createElement("p");
      p.className = "texto";
      p.textContent = texto;
      return p;
    }));

    const linhas = [...produto.detalhes];
    if (!temSeletorDeCor(produto) && produto.cores && produto.cores.length) {
      linhas.push([produto.cores.length > 1 ? "Cores" : "Cor", produto.cores.map((c) => c.nome).join(", ")]);
    }
    campoFicha.replaceChildren();
    linhas.forEach(([rotulo, valor]) => {
      const dt = document.createElement("dt");
      dt.textContent = rotulo;
      const dd = document.createElement("dd");
      dd.textContent = valor;
      campoFicha.append(dt, dd);
    });

    montarMiniaturas(produto);
    mostrarFoto(0);
    montarCores(produto);
    atualizarEncomenda();
    dialogo.querySelector(".detalhe__info").scrollTop = 0;
    dialogo.querySelector(".detalhe__caixa").scrollTop = 0;
  }

  function abrirDetalhe(produto, { origem = null, registrar = true } = {}) {
    preencherDetalhe(produto);
    if (origem) origemFoco = origem;
    if (!dialogo.open) {
      dialogo.classList.remove("fechando");
      dialogo.showModal();
      raiz.classList.add("detalhe-aberto");
    }
    if (registrar && location.hash !== `#${produto.id}`) {
      history.pushState({ detalhe: produto.id }, "", `#${produto.id}`);
      entradaNoHistorico = true;
    }
  }

  function fecharDetalhe({ mexerNoHistorico = true } = {}) {
    if (!dialogo.open || dialogo.classList.contains("fechando")) return;

    if (mexerNoHistorico) {
      if (entradaNoHistorico) history.back();
      else history.replaceState(null, "", location.pathname + location.search);
    }
    entradaNoHistorico = false;

    const concluir = () => {
      dialogo.classList.remove("fechando");
      dialogo.close();
    };
    if (movimentoReduzido) concluir();
    else {
      dialogo.classList.add("fechando");
      setTimeout(concluir, 280);
    }
  }

  dialogo.addEventListener("close", () => {
    raiz.classList.remove("detalhe-aberto");
    const card = galeria.produto && cards.get(galeria.produto.id);
    const destino = origemFoco || (card && card.querySelector("button"));
    if (destino) destino.focus({ preventScroll: true });
    origemFoco = null;
  });

  dialogo.addEventListener("cancel", (e) => {
    e.preventDefault();
    fecharDetalhe();
  });

  dialogo.querySelector("[data-fechar]").addEventListener("click", () => fecharDetalhe());

  dialogo.addEventListener("click", (e) => {
    if (e.target === dialogo) fecharDetalhe();
  });

  botaoAnterior.addEventListener("click", () => mostrarFoto(galeria.indice - 1));
  botaoProxima.addEventListener("click", () => mostrarFoto(galeria.indice + 1));

  dialogo.addEventListener("keydown", (e) => {
    if (!galeria.produto || galeria.produto.imagens.length < 2) return;
    if (e.key === "ArrowLeft") mostrarFoto(galeria.indice - 1);
    else if (e.key === "ArrowRight") mostrarFoto(galeria.indice + 1);
  });

  let toqueInicial = null;
  palco.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") toqueInicial = { x: e.clientX, y: e.clientY };
  });
  palco.addEventListener("pointerup", (e) => {
    if (!toqueInicial || galeria.produto.imagens.length < 2) return;
    const dx = e.clientX - toqueInicial.x;
    const dy = e.clientY - toqueInicial.y;
    toqueInicial = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) mostrarFoto(galeria.indice + (dx < 0 ? 1 : -1));
  });
  palco.addEventListener("pointercancel", () => { toqueInicial = null; });


  const produtoDoEndereco = () => produtos.find((p) => `#${p.id}` === decodeURIComponent(location.hash));

  window.addEventListener("popstate", () => {
    const produto = produtoDoEndereco();
    entradaNoHistorico = false;
    if (produto) abrirDetalhe(produto, { registrar: false });
    else fecharDetalhe({ mexerNoHistorico: false });
  });

  const inicial = produtoDoEndereco();
  if (inicial) abrirDetalhe(inicial, { origem: cards.get(inicial.id).querySelector("button"), registrar: false });
})();
