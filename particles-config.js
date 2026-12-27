particlesJS("particles-js", {
  "particles": {
    "number": {
      "value": 80,
      "density": {
        "enable": true,
        "value_area": 800
      }
    },
    "color": {
      "value": "#555555"
    },
    "shape": {
      "type": "circle"
    },
    "opacity": {
      "value": 0.5,
      "random": false
    },
    "size": {
      "value": 3,
      "random": true
    },
    "line_linked": {
      "enable": true,
      "distance": 150,
      "color": "#555555",
      "opacity": 0.4,
      "width": 1
    },
    "move": {
      "enable": true,
      "speed": 0.75,
      "direction": "none",
      "random": false,
      "straight": false,
      "out_mode": "out",
      "bounce": false
    }
  },
  "interactivity": {
    "detect_on": "canvas",
    "events": {
      "onhover": {
        "enable": true,
        "mode": "repulse"
      },
      "onclick": {
        "enable": true,
        "mode": "push"
      },
      "resize": true
    },
    "modes": {
      "repulse": {
        "distance": 150,
        "duration": 0.4
      },
      "push": {
        "particles_nb": 4
      }
    }
  },
  "retina_detect": true
});

// Botão que pausa e retoma o fundo animado. O fundo já começa parado para quem
// o pausou antes ou pediu menos movimento nas configurações do sistema.
(() => {
  const fundo = window.pJSDom[0].pJS;
  const [pausar, retomar] = document.documentElement.lang.startsWith("en")
    ? ["Pause animation", "Resume animation"]
    : ["Pausar animação", "Retomar animação"];

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "pausar-fundo";
  document.querySelector("header").after(botao);

  const animar = (ligado) => {
    fundo.particles.move.enable = ligado;
    cancelAnimationFrame(fundo.fn.drawAnimFrame); // evita dois desenhos ao mesmo tempo
    if (ligado) fundo.fn.vendors.draw();
    botao.innerHTML = `<i class="fa-solid ${ligado ? "fa-pause" : "fa-play"}" aria-hidden="true"></i><span>${ligado ? pausar : retomar}</span>`;
  };

  // O navegador pode bloquear o localStorage; sem ele, a escolha só vale para a página atual
  let escolha = null;
  try { escolha = localStorage.getItem("fundoAnimado"); } catch {}
  const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  animar(escolha ? escolha === "sim" : !menosMovimento);

  botao.addEventListener("click", () => {
    const ligar = !fundo.particles.move.enable;
    animar(ligar);
    try { localStorage.setItem("fundoAnimado", ligar ? "sim" : "nao"); } catch {}
  });
})();
