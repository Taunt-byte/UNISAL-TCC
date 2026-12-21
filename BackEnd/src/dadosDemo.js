// Dados de demonstração: uma distribuidora fictícia de informática ("NexTech Distribuidora")
// com 3 locais, ~40 produtos reais do mercado e 180 dias de vendas e reposições simuladas.
// Os números saem sempre iguais (gerador com semente fixa), bom para apresentações.
import bcrypt from "bcryptjs";
import { db, contar, transacao } from "./db.js";
import { BCRYPT_CUSTO } from "./seguranca.js";

export const DEMO = { nome: "Mariana Alves", email: "demo@nexgestor.com", senha: "demo1234" };
const OPERADOR = { nome: "Rafael Costa", email: "operador@nexgestor.com", senha: "demo1234" };

// [nome, localização, tipo, capacidade, responsável, inauguração]
const ARMAZENS = [
  ["CD Lorena", "Av. Peixoto de Castro, 1200 — Lorena/SP", "Paletes", 1800, "Mariana Alves", "15/03/2022"],
  ["Loja Guaratinguetá", "R. Comendador Rodrigues Alves, 85 — Centro, Guaratinguetá/SP", "Materiais Leves", 220, "Rafael Costa", "02/08/2023"],
  ["Depósito Aparecida", "Estr. Municipal do Itaguaçu, 450 — Aparecida/SP", "Paletes", 950, "Juliana Prado", "10/01/2024"],
];

// [nome, categoria, custo (R$), giro (vendas/dia no CD), onde fica: C = CD, L = Loja, D = Depósito, descrição]
// giro ~0 = produto encalhado (fica "parado" nas análises)
const PRODUTOS = [
  ["Mouse sem fio Logitech M170", "Periféricos", 54.9, 2.2, "CLD", "Mouse óptico sem fio 2,4 GHz, receptor USB"],
  ["Mouse gamer Redragon Cobra M711", "Periféricos", 89.9, 1.3, "CL", "RGB, 10.000 DPI, 7 botões programáveis"],
  ["Teclado Logitech K120 USB", "Periféricos", 59.9, 1.8, "CLD", "Teclado com fio ABNT2, resistente a respingos"],
  ["Teclado mecânico Redragon Kumara K552", "Periféricos", 189.9, 0.9, "CL", "Switch Outemu Blue, ABNT2, LED vermelho"],
  ["Combo teclado e mouse Logitech MK270", "Periféricos", 129.9, 1.1, "CLD", "Sem fio, ABNT2, receptor único"],
  ["Headset gamer HyperX Cloud Stinger 2", "Áudio", 249.9, 0.6, "CL", "Drivers de 50 mm, microfone com cancelamento de ruído"],
  ["Fone Bluetooth JBL Tune 520BT", "Áudio", 229.0, 0.8, "CL", "Até 57 h de bateria, dobrável"],
  ["Caixa de som JBL Go 3", "Áudio", 199.0, 0.7, "CL", "Bluetooth, à prova d'água IP67"],
  ["Webcam Logitech C920 Full HD", "Periféricos", 389.0, 0.35, "CL", "1080p 30 fps, microfone estéreo"],
  ['Monitor LG 24" IPS Full HD 24MK430H', "Monitores", 749.0, 0.45, "CD", "75 Hz, AMD FreeSync, HDMI/VGA"],
  ['Monitor Samsung 27" Curvo C27F390', "Monitores", 999.0, 0.25, "CD", "Curvatura 1800R, 60 Hz"],
  ['Monitor gamer AOC 24" 165 Hz 24G2SP', "Monitores", 1149.0, 0.2, "C", "Painel IPS, 1 ms, FreeSync Premium"],
  ["SSD Kingston NV2 500 GB NVMe", "Armazenamento", 219.0, 1.4, "CLD", "M.2 2280 PCIe 4.0, até 3.500 MB/s"],
  ["SSD Kingston NV2 1 TB NVMe", "Armazenamento", 359.0, 1.0, "CLD", "M.2 2280 PCIe 4.0, até 3.500 MB/s"],
  ["SSD SATA Crucial BX500 480 GB", "Armazenamento", 179.0, 1.2, "CLD", '2,5", até 540 MB/s'],
  ["HD externo Seagate Expansion 1 TB", "Armazenamento", 339.0, 0.5, "CL", "USB 3.0, portátil"],
  ["Pen drive SanDisk Ultra 64 GB", "Armazenamento", 39.9, 3.0, "CLD", "USB 3.0, até 130 MB/s"],
  ["Cartão microSD SanDisk 128 GB", "Armazenamento", 69.9, 1.6, "CL", "Classe 10, A1, com adaptador"],
  ["Memória Kingston Fury Beast 8 GB DDR4", "Hardware", 139.0, 1.1, "CD", "3200 MHz, CL16, dissipador"],
  ["Memória Kingston Fury Beast 16 GB DDR4", "Hardware", 259.0, 0.8, "CD", "3200 MHz, CL16, dissipador"],
  ["Processador AMD Ryzen 5 5600", "Hardware", 789.0, 0.3, "CD", "6 núcleos, 12 threads, AM4"],
  ["Processador Intel Core i5-12400F", "Hardware", 829.0, 0.25, "CD", "6 núcleos, LGA1700, sem vídeo integrado"],
  ["Placa-mãe ASUS Prime B450M-Gaming", "Hardware", 549.0, 0.2, "CD", "AM4, micro-ATX, DDR4"],
  ["Placa de vídeo RTX 4060 8 GB", "Hardware", 1899.0, 0.08, "C", "GDDR6, DLSS 3, 115 W"],
  ["Placa de vídeo RTX 4070 12 GB", "Hardware", 3999.0, 0.0, "C", "GDDR6X, DLSS 3 — encalhada desde a última compra"],
  ["Fonte Corsair CV550 550 W 80 Plus Bronze", "Energia", 329.0, 0.4, "CD", "PFC ativo, ventoinha de 120 mm"],
  ["Gabinete gamer Pichau Kazan com 3 fans", "Hardware", 279.0, 0.15, "CD", "Lateral em vidro temperado, RGB"],
  ["Nobreak SMS Net 4+ 600 VA", "Energia", 399.0, 0.25, "CD", "Bivolt, 4 tomadas"],
  ["Filtro de linha Intelbras EPE 1008 8 tomadas", "Energia", 59.9, 1.0, "CLD", "Proteção contra surtos, 1,5 m"],
  ["Cabo HDMI 2.0 4K 2 m", "Cabos e adaptadores", 24.9, 3.5, "CLD", "Suporta 4K 60 Hz e HDR"],
  ["Cabo de rede Cat6 2,5 m", "Cabos e adaptadores", 14.9, 2.8, "CLD", "Conectores RJ45 injetados"],
  ["Cabo USB-C para USB-C 1 m 60 W", "Cabos e adaptadores", 29.9, 2.4, "CLD", "Carregamento rápido e dados"],
  ["Adaptador USB-C para HDMI", "Cabos e adaptadores", 49.9, 0.9, "CL", "Saída 4K 30 Hz"],
  ["Carregador Baseus 20 W USB-C", "Cabos e adaptadores", 59.9, 1.5, "CL", "Power Delivery, compatível com iPhone/Android"],
  ["Roteador TP-Link Archer C6 AC1200", "Redes", 229.0, 0.5, "CD", "Dual band, 4 antenas, MU-MIMO"],
  ["Roteador TP-Link Archer AX23 Wi-Fi 6", "Redes", 399.0, 0.3, "CD", "AX1800, dual band"],
  ["Repetidor Wi-Fi TP-Link TL-WA850RE", "Redes", 99.9, 0.7, "CLD", "300 Mbps, botão de configuração rápida"],
  ["Switch TP-Link 8 portas Gigabit LS1008G", "Redes", 139.0, 0.4, "CD", "Plug and play, gabinete plástico"],
  ["Mousepad gamer grande 90x40 cm", "Periféricos", 49.9, 1.2, "CL", "Base emborrachada, bordas costuradas"],
  ["Suporte articulado para monitor ELG F80N", "Acessórios", 159.0, 0.2, "CD", 'Para monitores de 17" a 35", pistão a gás'],
  ["Cadeira gamer ThunderX3 TGC12", "Acessórios", 1099.0, 0.03, "D", "Reclinável 180°, suporta até 120 kg"],
];

// Fator de vendas por local: o CD vende mais (atacado), a loja vende varejo, o depósito pouco
const FATOR_LOCAL = { C: 1, L: 0.55, D: 0.3 };
// Movimento por dia da semana (domingo = 0): fim de semana mais fraco
const FATOR_DIA = [0.25, 1.1, 1.0, 1.0, 1.05, 1.2, 0.6];
// Lote de compra arredondado (fornecedores vendem em caixas)
const arredondar = (n, caixa) => Math.max(caixa, Math.round(n / caixa) * caixa);

/** Insere só o que estiver faltando (pode rodar várias vezes sem duplicar). */
export function popularDemo({ silencioso = false } = {}) {
  const log = (m) => !silencioso && console.log(m);

  transacao(() => {
    const insUser = db.prepare("INSERT INTO usuarios (nome, email, senha_hash, role, criado_em) VALUES (?, ?, ?, ?, ?)");
    const existe = db.prepare("SELECT 1 FROM usuarios WHERE email = ?");
    const desde = (dias) => new Date(Date.now() - dias * 86400000).toISOString();
    if (!existe.get(DEMO.email)) {
      insUser.run(DEMO.nome, DEMO.email, bcrypt.hashSync(DEMO.senha, BCRYPT_CUSTO), "admin", desde(200));
      log(`👤 Gerente (admin): ${DEMO.email} / ${DEMO.senha}`);
    }
    if (!existe.get(OPERADOR.email)) {
      insUser.run(OPERADOR.nome, OPERADOR.email, bcrypt.hashSync(OPERADOR.senha, BCRYPT_CUSTO), "operador", desde(150));
      log(`👤 Operador: ${OPERADOR.email} / ${OPERADOR.senha}`);
    }

    if (contar("armazens") === 0) {
      const ins = db.prepare(
        "INSERT INTO armazens (nome, localizacao, tipo, capacidade, responsavel, data_inauguracao) VALUES (?, ?, ?, ?, ?, ?)"
      );
      ARMAZENS.forEach((a) => ins.run(...a));
      log(`🏭 ${ARMAZENS.length} armazéns criados`);
    }

    if (contar("produtos") === 0) {
      const armazens = Object.fromEntries(
        db.prepare("SELECT id, nome FROM armazens").all().map((a) => [a.nome[0] === "C" ? "C" : a.nome[0] === "L" ? "L" : "D", a.id])
      );
      const usuarios = db.prepare("SELECT id FROM usuarios ORDER BY id").all().map((u) => u.id);
      const insProd = db.prepare(
        "INSERT INTO produtos (nome, quantidade, custo, categoria, descricao, armazem_id, data_chegada, criado_em) VALUES (?, 0, ?, ?, ?, ?, ?, ?) RETURNING id"
      );
      const insMov = db.prepare(
        "INSERT INTO movimentacoes (produto_id, produto_nome, tipo, quantidade, usuario_id, data) VALUES (?, ?, ?, ?, ?, ?)"
      );
      const atualizar = db.prepare("UPDATE produtos SET quantidade = ?, data_chegada = ? WHERE id = ?");

      // Gerador pseudoaleatório com semente fixa
      let semente = 2026;
      const rnd = () => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646;
      // Horário comercial (8h às 18h, horário de Brasília) no dia "d" dias atrás
      const horario = (d) => {
        const data = new Date(Date.now() - d * 86400000);
        data.setUTCHours(11 + Math.floor(rnd() * 10), Math.floor(rnd() * 60), Math.floor(rnd() * 60), 0);
        return data > new Date() ? new Date(Date.now() - rnd() * 3600000) : data;
      };
      // Dias com promoção (Black Friday ~ 4ª semana de novembro e campanhas pontuais)
      const promocao = (data) => {
        const m = data.getUTCMonth(), dia = data.getUTCDate();
        return (m === 10 && dia >= 24 && dia <= 30) ? 2.4 : (m === 11 && dia >= 15 && dia <= 23) ? 1.5 : 1;
      };

      let n = 0;
      for (const [nome, categoria, custo, giro, locais, descricao] of PRODUTOS) {
        for (const local of locais) {
          const armazemId = armazens[local];
          const media = giro * FATOR_LOCAL[local];
          const caixa = custo > 500 ? 2 : custo > 150 ? 5 : 10;
          // Estoque-alvo: cerca de 45 dias de venda; produtos parados recebem um lote só
          const alvo = media > 0.02 ? arredondar(media * 45, caixa) : arredondar(4 + rnd() * 4, caixa);
          const pontoPedido = Math.ceil(media * 10);
          const fornecedorAtrasado = rnd() < 0.08; // alguns itens ficam sem reposição nas últimas semanas

          const primeira = horario(180);
          const { id } = insProd.get(nome, custo, categoria, descricao, armazemId, primeira.toISOString().slice(0, 10), primeira.toISOString());
          let estoque = alvo;
          let ultimaChegada = primeira;
          let pedidoChegaEm = -1; // dia em que um pedido feito chega (prazo do fornecedor)
          insMov.run(id, nome, "entrada", alvo, usuarios[0], primeira.toISOString());

          for (let d = 179; d >= 0; d--) {
            const data = new Date(Date.now() - d * 86400000);
            // Chegada de pedido
            if (d === pedidoChegaEm) {
              const lote = arredondar(alvo - estoque + media * 5, caixa);
              estoque += lote;
              const quando = horario(d);
              ultimaChegada = quando;
              insMov.run(id, nome, "entrada", lote, usuarios[0], quando.toISOString());
              pedidoChegaEm = -1;
            }
            // Vendas do dia (algumas vendas são em quantidade maior, de clientes empresa)
            const esperado = media * FATOR_DIA[data.getUTCDay()] * promocao(data);
            let vendas = 0;
            for (let t = 0; t < 4; t++) if (rnd() < esperado / 4) vendas += rnd() < 0.12 ? 2 + Math.floor(rnd() * 4) : 1;
            vendas = Math.min(vendas, estoque);
            if (vendas > 0) {
              estoque -= vendas;
              insMov.run(id, nome, "saida", vendas, usuarios[Math.floor(rnd() * usuarios.length)], horario(d).toISOString());
            }
            // Faz o pedido quando chega ao ponto de pedido (prazo de entrega de 3 a 8 dias)
            if (estoque <= pontoPedido && pedidoChegaEm === -1 && media > 0.02 && !(fornecedorAtrasado && d < 21)) {
              pedidoChegaEm = Math.max(0, d - (3 + Math.floor(rnd() * 6)));
              if (pedidoChegaEm === d) pedidoChegaEm = -1;
            }
          }
          atualizar.run(estoque, ultimaChegada.toISOString().slice(0, 10), id);
          n++;
        }
      }
      log(`📦 ${n} produtos criados (${PRODUTOS.length} itens em ${ARMAZENS.length} locais)`);
    }
  });
}
