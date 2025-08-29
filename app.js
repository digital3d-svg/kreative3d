// static/app.js
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ============================
   * Smooth scroll vers les ancres
   * ============================ */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const targetId = a.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ============================
   * Lecture auto au survol / clic
   * ============================ */
  function setupHoverVideos() {
    const isHoverCapable = window.matchMedia('(hover: hover)').matches;
    $$('.hover-video[data-hover-play]').forEach(video => {
      video.muted = true;
      video.playsInline = true;

      const play = () => video.play().catch(() => {});
      const stop = () => { video.pause(); try { video.currentTime = 0; } catch {} };

      if (isHoverCapable) {
        video.addEventListener('mouseenter', play);
        video.addEventListener('mouseleave', stop);
        video.addEventListener('focus', play);
        video.addEventListener('blur', stop);
      } else {
        video.addEventListener('click', () => video.paused ? play() : video.pause());
      }
    });
  }

  /* ============================
   * Service label mapping
   * ============================ */
  function serviceLabel(key) {
    const map = {
      montage_video: 'Montage vidéo',
      animation_logo: 'Animation de logo',
      videos_publicitaires: 'Vidéos publicitaires'
    };
    return map[key] || key || '—';
  }

  /* ============================
   * Modal Détails
   * ============================ */
  const detailsModal = $('#details-modal');
  const projectModal = $('#project-form-modal');

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modal.querySelector('button, [tabindex]:not([tabindex="-1"])')?.focus();
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    const mediaWrap = $('.modal-media', modal);
    if (mediaWrap) mediaWrap.innerHTML = '';
    document.body.style.overflow = '';
  }

  /* ============================
   * Gestion boutons "Détails"
   * ============================ */
  $$('.btn-details[data-action="open-details"]').forEach(btn => {
    btn.addEventListener('click', e => {
      const card = e.currentTarget.closest('.product-card');
      if (!card) return;

      const { title, description, service, mediaType, mediaSrc, thumb } = card.dataset;

      // Injecter infos
      $('#details-title', detailsModal).textContent = title || 'Détail';
      $('#details-desc', detailsModal).textContent = description || '';
      $('#details-service', detailsModal).textContent = serviceLabel(service);

      // Injecter média
      const mediaWrap = $('.modal-media', detailsModal);
      mediaWrap.innerHTML = '';
      if (mediaType === 'youtube' || (mediaSrc && mediaSrc.includes('youtube.com/embed'))) {
        let src = mediaSrc;
        if (src && !src.includes('rel=')) src += (src.includes('?') ? '&' : '?') + 'rel=0';
        const iframe = document.createElement('iframe');
        iframe.width = '100%';
        iframe.height = '360';
        iframe.src = src;
        iframe.frameBorder = '0';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        mediaWrap.appendChild(iframe);
      } else if (mediaType === 'video' || mediaSrc) {
        const video = document.createElement('video');
        video.controls = true;
        video.playsInline = true;
        video.poster = thumb || '';
        video.style.width = '100%';
        const source = document.createElement('source');
        source.src = mediaSrc;
        source.type = 'video/mp4';
        video.appendChild(source);
        mediaWrap.appendChild(video);
      } else if (mediaType === 'image') {
        const img = new Image();
        img.src = thumb || mediaSrc;
        img.alt = title || 'Aperçu';
        mediaWrap.appendChild(img);
      } else {
        mediaWrap.textContent = 'Aperçu indisponible.';
      }

      openModal(detailsModal);
    });
  });

  /* ============================
   * Ouvrir formulaire projet
   * ============================ */
  $$('[data-action="open-project-form"]').forEach(btn => {
    btn.addEventListener('click', () => {
      openModal(projectModal);
      projectModal.style.zIndex = '2100';
    });
  });

  /* ============================
   * Fermeture modales
   * ============================ */
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.matches('[data-action="close-details"]')) closeModal(detailsModal);
    if (t.matches('[data-action="close-project-form"]')) closeModal(projectModal);
    if (t.classList.contains('modal-backdrop')) {
      const modal = t.closest('.modal');
      if (modal) closeModal(modal);
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const openModals = $$('.modal.is-open');
      if (openModals.length) closeModal(openModals[openModals.length - 1]);
    }
  });

  /* ============================
   * Estimation prix dynamique
   * ============================ */
  const serviceSelect = $('#service');
  const urgentCheckbox = $('#urgent');
  const priceEl = $('#price-estimate');

  function getBasePrice() {
    const opt = serviceSelect?.options[serviceSelect.selectedIndex];
    const raw = opt?.dataset.basePrice || '0';
    const val = parseFloat(raw);
    return Number.isNaN(val) ? 0 : val;
  }

  function formatCurrency(amount) {
    const currency = priceEl?.dataset.currency || 'XOF';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0
    }).format(amount);
  }

  function updateEstimate() {
    const base = getBasePrice();
    const urgentMult = urgentCheckbox?.checked ? parseFloat(urgentCheckbox.dataset.urgentMultiplier || '1.25') : 1;
    const total = Math.round(base * urgentMult);
    if (priceEl) priceEl.textContent = formatCurrency(total);
  }

  serviceSelect?.addEventListener('change', updateEstimate);
  urgentCheckbox?.addEventListener('change', updateEstimate);
  updateEstimate();

  /* ============================
   * Soumission formulaire projet via WhatsApp
   * ============================ */
  const form = $('#project-form');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const phoneNumber = "2250160749786";

      const message = 
`📩 *Nouvelle demande de projet*

👤 *Nom / Entreprise* : ${data.client_name || "—"}
🎯 *Service* : ${serviceLabel(data.service)}
📍 *Localité* : ${data.locality || "—"}
💰 *Budget* : ${data.budget || "—"}
⏳ *Délai* : ${data.deadline || "—"}
⚡ *Urgent* : ${data.urgent ? "Oui" : "Non"}
💼 *Profession* : ${data.profession || "—"}
📊 *Estimation* : ${priceEl?.textContent || "—"}

───────────────
✍️ Envoyé depuis le site Digital 3D`;

      window.open(`https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`, "_blank");

      form.reset();
      updateEstimate();
      closeModal(projectModal);
      closeModal(detailsModal);
    });
  }

  /* ============================
   * Initialisation
   * ============================ */
  setupHoverVideos();
})();
