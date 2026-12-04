(() => {
  "use strict";

  const produtos = window.KELLE_PRODUTOS || [];
  const PAGINA_CONTATO = "contato.html";

  const temSeletorDeCor = (produto) =>
    Boolean(produto.cores && produto.cores.length) &&
    (produto.categoria !== "amigurumis" || produto.seletorDeCor === true);

  const podeEncomendar = (cor) => Boolean(cor) && cor.disponivel !== false;

  function endereco(produto, cor) {
    const parametros = new URLSearchParams({ peca: produto.id });
    if (cor) parametros.set("cor", cor.nome);
    return `${PAGINA_CONTATO}?${parametros}`;
  }

  function ler(busca = location.search) {
    const parametros = new URLSearchParams(busca);
    const produto = produtos.find((p) => p.id === parametros.get("peca"));
    if (!produto) return null;
    if (!temSeletorDeCor(produto)) return { produto, cor: null };
    const cor = produto.cores.find((c) => c.nome === parametros.get("cor"));
    return podeEncomendar(cor) ? { produto, cor } : null;
  }

  const mensagem = ({ produto, cor }) => cor
    ? `Gostaria de confirmar a disponibilidade da peça ${produto.nome} na cor ${cor.nome.toLocaleLowerCase("pt-BR")} e receber o orçamento.`
    : `Gostaria de confirmar a disponibilidade da peça ${produto.nome} e receber o orçamento.`;

  window.KelleEncomenda = { temSeletorDeCor, podeEncomendar, endereco, ler, mensagem };


  const formulario = document.querySelector(".formulario");
  const resumo = document.querySelector("[data-resumo]");
  if (!formulario || !resumo) return;

  const encomenda = ler();
  if (!encomenda) return;

  const { produto, cor } = encomenda;
  const campoMensagem = formulario.querySelector("#mensagem");
  const textoInicial = mensagem(encomenda);

  const foto = resumo.querySelector("[data-resumo-foto]");
  const capa = produto.imagens[0];
  foto.src = `${capa.arquivo}-800.jpg`;
  foto.width = capa.largura;
  foto.height = capa.altura;
  foto.alt = `Foto da peça ${produto.nome}`;
  if (capa.foco) foto.style.objectPosition = capa.foco;

  resumo.querySelector("[data-resumo-nome]").textContent = produto.nome;

  const rotuloCor = resumo.querySelector("[data-resumo-rotulo-cor]");
  const valorCor = resumo.querySelector("[data-resumo-cor]");
  const bolinha = resumo.querySelector("[data-resumo-bolinha]");
  if (cor) {
    const [tom1, tom2] = Array.isArray(cor.hex) ? cor.hex : [cor.hex];
    bolinha.style.setProperty("--cor", tom1);
    bolinha.style.setProperty("--cor2", tom2 || tom1);
    valorCor.textContent = cor.nome;
  } else {
    rotuloCor.textContent = produto.cores.length > 1 ? "Cores da peça" : "Cor da peça";
    valorCor.textContent = produto.cores.map((c) => c.nome).join(", ");
    bolinha.hidden = true;
  }

  formulario.querySelector("[data-encomenda-peca]").value = produto.nome;
  formulario.querySelector("[data-encomenda-cor]").value = cor ? cor.nome : "";
  const assuntoEncomenda = formulario.querySelector("#assunto-encomenda");
  if (assuntoEncomenda) assuntoEncomenda.checked = true;
  campoMensagem.value = textoInicial;
  resumo.hidden = false;

  requestAnimationFrame(() => resumo.scrollIntoView({ block: "start", behavior: "instant" }));

  function encerrar() {
    resumo.hidden = true;
    formulario.querySelector("[data-encomenda-peca]").value = "";
    formulario.querySelector("[data-encomenda-cor]").value = "";
    history.replaceState(null, "", location.pathname);
  }

  resumo.querySelector("[data-resumo-remover]").addEventListener("click", () => {
    if (campoMensagem.value === textoInicial) campoMensagem.value = "";
    encerrar();
    campoMensagem.focus();
  });

  formulario.addEventListener("submit", () => {
    if (formulario.hidden) encerrar();
  });
})();
