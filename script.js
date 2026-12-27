// Este script serve às duas versões do site: o idioma vem de <html lang="...">
const emIngles = document.documentElement.lang.startsWith('en');

// Quem pede menos movimento nas configurações do sistema vê tudo já na posição final
const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Aguarda o conteúdo da página carregar completamente
window.addEventListener('DOMContentLoaded', () => {

    // Seleciona todas as seções que têm um ID e todos os links de navegação
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('nav a');

    // Função que será executada ao rolar a página
    const onScroll = () => {
        const scrollY = window.scrollY;
        // Em telas muito altas a página acaba antes de "Contato" chegar ao topo: no fim dela, é a seção atual
        const noFim = scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        sections.forEach(current => {
            const sectionHeight = current.offsetHeight;
            // Pelo menu, a seção para a 90px do topo (scroll-padding-top no style.css): com 100, já conta como atual
            const sectionTop = current.offsetTop - 100;
            const sectionId = current.getAttribute('id');

            // Verifica se o link de navegação correspondente existe antes de tentar acessá-lo
            const navLink = document.querySelector(`nav a[href*=${sectionId}]`);
            if (navLink) {
                const naSecao = scrollY > sectionTop && scrollY <= sectionTop + sectionHeight;
                if (noFim ? sectionId === 'contato' : naSecao) {
                    navLink.classList.add('active-link');
                } else {
                    navLink.classList.remove('active-link');
                }
            }
        });
    };

    window.addEventListener('scroll', onScroll);

    // MENU RESPONSIVO (hambúrguer)
    const toggle = document.querySelector(".menu-toggle");
    const navMenu = document.querySelector("nav ul");
    if (toggle && navMenu) {
        const abrirMenu = (aberto) => {
            navMenu.classList.toggle("show", aberto);
            toggle.setAttribute("aria-expanded", aberto); // avisa o leitor de tela
        };

        toggle.addEventListener("click", () => abrirMenu(!navMenu.classList.contains("show")));

        // Escolher um item fecha o menu, para ele não cobrir a seção
        navMenu.addEventListener("click", (e) => {
            if (e.target.closest("a")) abrirMenu(false);
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && navMenu.classList.contains("show")) {
                abrirMenu(false);
                toggle.focus();
            }
        });
    }

    // Criar grafo responsivo
    createGraph();
    window.addEventListener("resize", createGraph);
});

// ----------------- GRAFO DE CONTATOS (D3) -----------------
const contatos = {
    nodes: [
        { id: "Felipe", group: 1 },
        { id: "GitHub", group: 2, url: "https://github.com/Feimac" },
        { id: "LinkedIn", group: 2, url: "https://www.linkedin.com/in/felipe-snitynski-camillo-07b09a1b1/" },
        { id: "Email", group: 2, url: "mailto:felipescamillo2018@gmail.com" }
    ],
    links: [
        { source: "Felipe", target: "GitHub" },
        { source: "Felipe", target: "LinkedIn" },
        { source: "Felipe", target: "Email" }
    ]
};

function createGraph() {
    const container = document.getElementById("grafico-contatos");
    if (!container) return;

    const width = container.offsetWidth;
    const height = 400;

    // No celular, rolar a página dispara "resize" sem mudar a largura:
    // refazer o grafo nesse caso tiraria o foco de quem está em um dos links
    const svgAnterior = d3.select("#grafico-contatos").select("svg");
    if (!svgAnterior.empty() && +svgAnterior.attr("width") === width) return;

    // Limpa SVG anterior (para evitar duplicação ao redimensionar)
    svgAnterior.remove();

    const svg = d3.select("#grafico-contatos").append("svg")
        .attr("width", width)
        .attr("height", height)
        .attr("viewBox", [0, 0, width, height]);

    const simulation = d3.forceSimulation(contatos.nodes)
        .force("link", d3.forceLink(contatos.links).id(d => d.id).distance(150))
        .force("charge", d3.forceManyBody().strength(-400))
        .force("center", d3.forceCenter(width / 2, height / 2));

    // Cria as linhas (links)
    const link = svg.append("g")
        .attr("stroke", "#767676")
        .selectAll("line")
        .data(contatos.links)
        .join("line")
        .attr("stroke-width", 2);

    // Cria os nós. São links de verdade, para funcionar também pelo teclado e pelo leitor de tela
    const nodeGroup = svg.append("g")
        .selectAll("a")
        .data(contatos.nodes)
        .join("a")
        .attr("href", d => d.url || null)
        .attr("target", d => d.url?.startsWith("http") ? "_blank" : null)
        .attr("rel", "noopener")
        .style("cursor", "pointer")
        .on("mouseover", function() {
            d3.select(this).select("circle").transition().duration(200).attr("r", 35);
            d3.select(this).select("foreignObject").transition().duration(200)
                .attr("width", 40).attr("height", 40).attr("x", -20).attr("y", -20);
        })
        .on("mouseout", function() {
            d3.select(this).select("circle").transition().duration(200).attr("r", 30);
            d3.select(this).select("foreignObject").transition().duration(200)
                .attr("width", 30).attr("height", 30).attr("x", -15).attr("y", -15);
        })
        .call(d3.drag()
            .on("start", (event, d) => dragstarted(event, d, simulation))
            .on("drag", dragged)
            .on("end", (event, d) => dragended(event, d, simulation))
        );

    // Círculos de fundo dos nós
    nodeGroup.append("circle")
        .attr("r", 30)
        .attr("fill", d => d.group === 1 ? "#1a73e8" : "#e65100");

    // Ícones Font Awesome usando foreignObject
    nodeGroup.append("foreignObject")
        .attr("x", -15)
        .attr("y", -15)
        .attr("width", 30)
        .attr("height", 30)
        .html(d => `
            <i aria-hidden="true" class="${
                d.id === 'GitHub' ? 'fa-brands fa-github' :
                d.id === 'LinkedIn' ? 'fa-brands fa-linkedin' :
                d.id === 'Email' ? 'fa-solid fa-envelope' :
                'fa-solid fa-user'
            }" 
            style="font-size:24px;color:white;display:flex;justify-content:center;align-items:center;width:100%;height:100%;"></i>
        `);

    // Texto abaixo do nó
    nodeGroup.append("text")
        .text(d => d.id)
        .attr("font-size", 16)
        .attr("dy", 50)
        .attr("text-anchor", "middle")
        .attr("fill", "var(--text)");

    // Atualiza posições dinamicamente
    const atualizarPosicoes = () => {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);
        nodeGroup.attr("transform", d => `translate(${d.x},${d.y})`);
    };
    simulation.on("tick", atualizarPosicoes);

    if (reduzirMovimento) {
        simulation.stop().tick(300);
        atualizarPosicoes();
    }
}

// Funções de arrasto
function dragstarted(event, d, simulation) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
}

function dragged(event, d) {
    d.fx = event.x;
    d.fy = event.y;
}

function dragended(event, d, simulation) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
}
    const wrappers = document.querySelectorAll('.carrosel-wrapper');

    wrappers.forEach(inicializarCarrossel);

    function inicializarCarrossel(wrapper) {
        const track    = wrapper.querySelector('.carrosel-track');
        const btnLeft   = wrapper.querySelector('.btn-left');
        const btnRight = wrapper.querySelector('.btn-right');

        if (!track) return;

        // ---------- Passo dinâmico (#2) ----------
        function calcularPasso() {
            const card = track.querySelector('.carrosel-card');
            if (!card) return 340;
            const gap = parseInt(getComputedStyle(track).gap) || 20;
            return card.offsetWidth + gap;
        }

        function rolar(direcao) {
            dotClicado = -1;
            track.scrollBy({
                left: direcao * calcularPasso(),
                behavior: reduzirMovimento ? 'auto' : 'smooth'
            });
        }

        if (btnLeft)  btnLeft.addEventListener('click',  () => rolar(-1));
        if (btnRight) btnRight.addEventListener('click', () => rolar(1));

        // ---------- Setas inteligentes (#1) ----------
        function atualizarBotoes() {
            const scrollEnd = track.scrollWidth - track.clientWidth - 1;
            if (btnLeft)  btnLeft.disabled  = track.scrollLeft <= 1;
            if (btnRight) btnRight.disabled = track.scrollLeft >= scrollEnd;
            atualizarDots();
        }

        // ---------- Dots de posição (#12) ----------
        let dotsContainer = null;
        let dotClicado = -1;   // -1 = nenhum
        const cards = track.querySelectorAll('.carrosel-card');

        function criarDots() {
            if (cards.length <= 1) return;
            dotsContainer = document.createElement('div');
            dotsContainer.className = 'carrosel-dots';
            dotsContainer.setAttribute('role', 'group');
            dotsContainer.setAttribute('aria-label', emIngles ? 'Select carousel item' : 'Selecionar item do carrossel');

            cards.forEach((card, i) => {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.setAttribute('aria-label', emIngles ? `Go to item ${i + 1}` : `Ir para o item ${i + 1}`);
                dot.addEventListener('click', () => {
                    dotClicado = i;
                    track.scrollTo({
                        left: card.offsetLeft - track.offsetLeft,
                        behavior: reduzirMovimento ? 'auto' : 'smooth'
                    });
                    atualizarDots();   // se o card já está na tela, não há rolagem para atualizar a marca
                });
                dotsContainer.appendChild(dot);
            });

            // insere logo após o wrapper, dentro do container
            wrapper.parentNode.insertBefore(dotsContainer, wrapper.nextSibling);
        }

        function atualizarDots() {
            if (!dotsContainer) return;
            const dots = dotsContainer.querySelectorAll('button');
            // Ponto em que a rolagem para em cada card; nenhum passa do fim dela
            const fim = track.scrollWidth - track.clientWidth;
            const paradas = [...cards].map(card => Math.min(card.offsetLeft - track.offsetLeft, fim));
            // card "ativo" = o da parada mais próxima
            let ativo = 0;
            paradas.forEach((parada, i) => {
                if (Math.abs(parada - track.scrollLeft) < Math.abs(paradas[ativo] - track.scrollLeft)) ativo = i;
            });
            // Em telas largas, os últimos cards param juntos, no fim: vale o último ou o da bolinha clicada
            if (fim > 0 && paradas[ativo] === fim) ativo = cards.length - 1;
            if (paradas[dotClicado] === paradas[ativo]) ativo = dotClicado;
            dots.forEach((dot, i) => {
                dot.setAttribute('aria-current', i === ativo ? 'true' : 'false');
            });
        }

        // ---------- Navegação por teclado (setas ← →) ----------
        // O leitor de tela anuncia o trilho com o título da seção (ex.: "Artigos Pessoais")
        track.setAttribute('tabindex', '0');
        track.setAttribute('role', 'group');
        track.setAttribute('aria-labelledby', track.closest('section').getAttribute('aria-labelledby'));
        track.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); rolar(1);  }
            if (e.key === 'ArrowLeft')  { e.preventDefault(); rolar(-1); }
        });

        // ---------- Listeners ----------
        track.addEventListener('scroll', atualizarBotoes, { passive: true });
        // Se a rolagem parou antes do fim, a bolinha clicada antes não conta mais
        track.addEventListener('scrollend', () => {
            if (track.scrollLeft < track.scrollWidth - track.clientWidth - 1) dotClicado = -1;
        });
        window.addEventListener('resize', atualizarBotoes);

        // ---------- Inicialização ----------
        criarDots();
        atualizarBotoes();
    }
// Agora sim vem a função de animação
function animacaoDeDigitacao() {
    const elementoTitulo = document.getElementById("titulo-animado");
    if (!elementoTitulo) return;

    // A digitação é só visual: o leitor de tela lê o texto completo, em .so-leitor
    const digitado = elementoTitulo.querySelector(".digitado");
    const textoCorreto = emIngles ? "Hi, my name is Felipe" : "Olá, meu nome é Felipe";
    const textoErrado = emIngles ? "Hi, my name is Felpw" : "Olá, meu nome é Felpw";

    if (reduzirMovimento) {
        digitado.textContent = textoCorreto;
        return;
    }

    // Com estes tempos, a animação inteira acaba em menos de 5 segundos (WCAG 2.2.2)
    const velocidadeDigitacao = 90;
    const velocidadeApagar = 80;
    const tempoPausa = 600;

    elementoTitulo.classList.add("cursor-piscando");

    function digitar(texto, callback) {
        let i = 0;
        const intervalo = setInterval(() => {
            digitado.textContent += texto.charAt(i);
            i++;
            if (i > texto.length - 1) {
                clearInterval(intervalo);
                if (callback) setTimeout(callback, tempoPausa);
            }
        }, velocidadeDigitacao);
    }

    function apagar(caracteres, callback) {
        let i = 0;
        const intervalo = setInterval(() => {
            digitado.textContent = digitado.textContent.slice(0, -1);
            i++;
            if (i >= caracteres) {
                clearInterval(intervalo);
                if (callback) setTimeout(callback, tempoPausa / 2);
            }
        }, velocidadeApagar);
    }

    digitar(textoErrado, () => {
        apagar(2, () => {
            digitar("ipe", () => {
                setTimeout(() => {
                    elementoTitulo.classList.remove("cursor-piscando");
                }, tempoPausa);
            });
        });
    });
}

window.addEventListener('DOMContentLoaded', animacaoDeDigitacao);

