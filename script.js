// ========================================
// KILLÆ JUICY - Music Player & Functionalities
// ========================================

const tracks = [
  {
    id: 1,
    name: 'Appetite',
    release: '(Single)',
    file: 'audio/appetite/loading_appetite.mp3',
    cover: 'img/appetite.jpg',
    spotify: 'https://open.spotify.com/intl-pt/album/4QsdgyXLNogifuhNuHGOIL?si=E3nuxSIYSZiO8cNXwcIKdg',
    fallback: 'Single de estreia do KILLÆ JUICY'
  },
  {
    id: 2,
    name: 'Sea Groove',
    release: '(EP The Floating Session)',
    file: 'audio/sea_groove/loading_sea_groove.mp3',
    cover: 'img/the_floating_session.jpg',
    spotify: 'https://open.spotify.com/intl-pt/album/0UBEbEQ8cQ5LFEmjrB3jSP?si=Wrt7s5KJTRuks_bD2ydvSA',
    fallback: 'Segunda faixa do EP The Floating Session'
  },
  {
    id: 3,
    name: 'Thompson',
    release: '(EP The Floating Session)',
    file: 'audio/thompson/loading_thompson.mp3',
    cover: 'img/the_floating_session.jpg',
    spotify: 'https://open.spotify.com/intl-pt/album/0UBEbEQ8cQ5LFEmjrB3jSP?si=Wrt7s5KJTRuks_bD2ydvSA',
    fallback: 'Terceira faixa do EP The Floating Session'
  },
  {
    id: 4,
    name: 'Offset',
    release: '(EP The Floating Session)',
    file: 'audio/offset/loading_offset.mp3',
    cover: 'img/the_floating_session.jpg',
    spotify: 'https://open.spotify.com/intl-pt/album/0UBEbEQ8cQ5LFEmjrB3jSP?si=Wrt7s5KJTRuks_bD2ydvSA',
    fallback: 'Quarta faixa do EP The Floating Session'
  },
  {
    id: 5,
    name: 'Lonesome Echoes',
    release: '(Single)',
    file: 'audio/lonesome_echoes/loading_lonesome_echoes.mp3',
    cover: 'img/lonesome_echoes.jpg',
    spotify: 'https://open.spotify.com/intl-pt/album/7yytiHz5JPHndZ18ju1WVL?si=_iw9QETJQNGAnSXVzBZqzQ',
    fallback: 'Quinta faixa do catálogo KILLÆ JUICY'
  }
];

let currentTrackIndex = 0;
let lastVolume = 1;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function copyTextFallback(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (_) {
    ok = false;
  }
  document.body.removeChild(textarea);
  return Promise.resolve(ok);
}

document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.main-header');
  const pageContent = document.querySelector('.page-content');
  const sections = document.querySelectorAll('main section[id]');

  function syncHeaderOffset() {
    if (!header) return;
    const height = Math.ceil(header.getBoundingClientRect().height);
    if (pageContent) {
      pageContent.style.paddingTop = `${height}px`;
    }
    sections.forEach((section) => {
      section.style.scrollMarginTop = `${height + 12}px`;
    });
  }

  syncHeaderOffset();
  window.addEventListener('resize', syncHeaderOffset, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncHeaderOffset);
  }

  const audioPlayer = document.getElementById('audio-player');
  const playPauseBtn = document.querySelector('.play-pause');
  const iconPlay = playPauseBtn ? playPauseBtn.querySelector('.icon-play') : null;
  const iconPause = playPauseBtn ? playPauseBtn.querySelector('.icon-pause') : null;
  const prevBtn = document.querySelector('.prev-track');
  const nextBtn = document.querySelector('.next-track');
  const progressBar = document.querySelector('.progress-bar');
  const currentTimeDisplay = document.querySelector('.current-time');
  const durationDisplay = document.querySelector('.duration');
  const volumeSlider = document.querySelector('.volume-slider');
  const muteBtn = document.querySelector('.btn-mute');
  const statusDisplay = document.querySelector('.player-status');
  const trackNameDisplay = document.querySelector('.player-info .track-name');
  const trackReleaseDisplay = document.querySelector('.player-info .track-release');
  const trackCover = document.querySelector('.player-info .track-cover');
  const trackListItems = document.querySelectorAll('.track-list-item');

  function setStatus(message, isError = false) {
    if (!statusDisplay) return;
    statusDisplay.textContent = message;
    statusDisplay.style.color = isError ? '#f4f4f5' : '#a1a1aa';
  }

  function setPlayButtonState(playing) {
    if (!playPauseBtn) return;
    if (iconPlay && iconPause) {
      iconPlay.style.display = playing ? 'none' : 'block';
      iconPause.style.display = playing ? 'block' : 'none';
    } else {
      playPauseBtn.textContent = playing ? 'Pause' : 'Play';
    }
    playPauseBtn.setAttribute('aria-label', playing ? 'Pausar' : 'Tocar');
  }

  function updateTrackListUI(activeIndex) {
    trackListItems.forEach((item, index) => {
      item.classList.toggle('active', index === activeIndex);
    });
  }

  function loadTrack(index, autoplay = false) {
    currentTrackIndex = (index + tracks.length) % tracks.length;
    const track = tracks[currentTrackIndex];

    if (trackNameDisplay) trackNameDisplay.textContent = track.name;
    if (trackReleaseDisplay) trackReleaseDisplay.textContent = track.release;
    if (trackCover) {
      trackCover.style.display = 'block';
      trackCover.src = track.cover;
      trackCover.alt = `Capa: ${track.name}`;
    }

    if (progressBar) progressBar.value = 0;
    if (currentTimeDisplay) currentTimeDisplay.textContent = '0:00';
    if (durationDisplay) durationDisplay.textContent = '0:00';

    updateTrackListUI(currentTrackIndex);
    setStatus('');

    if (!audioPlayer) {
      setStatus('Elemento de áudio não encontrado no HTML.', true);
      return;
    }

    audioPlayer.src = track.file;
    audioPlayer.load();

    if (autoplay) {
      playAudio();
    } else {
      setPlayButtonState(false);
    }
  }

  function playAudio() {
    if (!audioPlayer) return;
    const track = tracks[currentTrackIndex];

    if (!audioPlayer.src) {
      audioPlayer.src = track.file;
      audioPlayer.load();
    }

    const playPromise = audioPlayer.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setPlayButtonState(true);
          setStatus('');
        })
        .catch((err) => {
          setPlayButtonState(false);
          setStatus(`Não foi possível iniciar "${track.file}" (${err.name}).`, true);
        });
    }
  }

  function pauseAudio() {
    if (!audioPlayer) return;
    audioPlayer.pause();
    setPlayButtonState(false);
  }

  function togglePlayPause() {
    if (!audioPlayer) return;
    if (audioPlayer.paused) {
      playAudio();
    } else {
      pauseAudio();
    }
  }

  function nextTrack() {
    loadTrack(currentTrackIndex + 1, true);
  }

  function prevTrack() {
    loadTrack(currentTrackIndex - 1, true);
  }

  if (audioPlayer) {
    audioPlayer.addEventListener('loadedmetadata', () => {
      if (durationDisplay) {
        durationDisplay.textContent = formatTime(audioPlayer.duration);
      }
    });

    audioPlayer.addEventListener('timeupdate', () => {
      if (Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0 && progressBar) {
        progressBar.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
      }
      if (currentTimeDisplay) {
        currentTimeDisplay.textContent = formatTime(audioPlayer.currentTime);
      }
      if (durationDisplay && Number.isFinite(audioPlayer.duration)) {
        durationDisplay.textContent = formatTime(audioPlayer.duration);
      }
    });

    audioPlayer.addEventListener('play', () => setPlayButtonState(true));
    audioPlayer.addEventListener('pause', () => setPlayButtonState(false));
    audioPlayer.addEventListener('ended', () => nextTrack());

    audioPlayer.addEventListener('error', () => {
      const track = tracks[currentTrackIndex];
      setPlayButtonState(false);
      setStatus(`Erro ao carregar arquivo: ${track.file}. Verifique se o servidor local está rodando.`, true);
    });
  }

  if (playPauseBtn) {
    playPauseBtn.addEventListener('click', togglePlayPause);
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', nextTrack);
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', prevTrack);
  }

  if (progressBar && audioPlayer) {
    progressBar.addEventListener('input', (e) => {
      if (Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
        audioPlayer.currentTime = (Number(e.target.value) / 100) * audioPlayer.duration;
      }
    });
  }

  if (volumeSlider && audioPlayer) {
    volumeSlider.addEventListener('input', () => {
      const val = Number(volumeSlider.value);
      audioPlayer.volume = val;
      audioPlayer.muted = val === 0;
      if (val > 0) lastVolume = val;
    });
  }

  if (muteBtn && audioPlayer && volumeSlider) {
    muteBtn.addEventListener('click', () => {
      if (audioPlayer.muted || Number(volumeSlider.value) === 0) {
        const restore = lastVolume > 0 ? lastVolume : 0.8;
        audioPlayer.muted = false;
        audioPlayer.volume = restore;
        volumeSlider.value = restore;
      } else {
        lastVolume = Number(volumeSlider.value) || 1;
        audioPlayer.muted = true;
        volumeSlider.value = 0;
      }
    });
  }

  trackListItems.forEach((item, index) => {
    item.addEventListener('click', () => {
      loadTrack(index, true);
    });
  });

  // Botão de copiar e-mail
  const copyBtn = document.querySelector('.btn-copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const email = copyBtn.getAttribute('data-clipboard') || 'junio_rs@outlook.com';
      const original = copyBtn.textContent;

      const onSuccess = () => {
        copyBtn.textContent = 'Copiado';
        setTimeout(() => {
          copyBtn.textContent = original;
        }, 2000);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(onSuccess).catch(() => {
          copyTextFallback(email).then((ok) => {
            if (ok) onSuccess();
          });
        });
      } else {
        copyTextFallback(email).then((ok) => {
          if (ok) onSuccess();
        });
      }
    });
  }

  // Validação do formulário de contato
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const nome = document.getElementById('nome').value.trim();
      const email = document.getElementById('email').value.trim();
      const mensagem = document.getElementById('mensagem').value.trim();

      const mensagensErro = [];
      if (nome.length < 3) mensagensErro.push('Nome deve ter pelo menos 3 caracteres');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) mensagensErro.push('E-mail inválido');
      if (mensagem.length < 10) mensagensErro.push('Mensagem deve ter pelo menos 10 caracteres');

      if (mensagensErro.length === 0) {
        const btnSubmit = form.querySelector('.btn-submit');
        const originalText = btnSubmit.textContent;
        btnSubmit.textContent = 'Enviado!';
        btnSubmit.style.background = 'var(--accent-default)';

        setTimeout(() => {
          form.reset();
          btnSubmit.textContent = originalText;
          btnSubmit.style.background = '';
        }, 2000);
      } else {
        alert('Por favor, corrija os seguintes erros:\n\n' + mensagensErro.join('\n'));
      }
    });
  }

  // Destaque do item selecionado no menu
  const navLinks = document.querySelectorAll('.main-nav a');

  function setActiveNavLink(targetId) {
    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      link.classList.toggle('active', href === `#${targetId}`);
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        setActiveNavLink(href.slice(1));
      }
    });
  });

  function updateActiveNavOnScroll() {
    let currentId = 'home';
    const headerHeight = header ? header.getBoundingClientRect().height : 72;
    const triggerOffset = headerHeight + 58;

    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= triggerOffset) {
        currentId = section.id;
      }
    });

    setActiveNavLink(currentId);
  }

  window.addEventListener('scroll', updateActiveNavOnScroll, { passive: true });
  window.addEventListener('hashchange', () => {
    if (window.location.hash) {
      setActiveNavLink(window.location.hash.slice(1));
    }
  });
  updateActiveNavOnScroll();

  // Carrega a primeira faixa sem disparar autoplay bloqueado
  loadTrack(0, false);
});