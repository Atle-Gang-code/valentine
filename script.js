// Initialize configuration
const config = window.VALENTINE_CONFIG;

// Validate configuration
function validateConfig() {
    const warnings = [];

    // Check required fields
    if (!config.valentineName) {
        warnings.push("Valentine's name is not set! Using default.");
        config.valentineName = "My Love";
    }

    // Validate colors
    const isValidHex = (hex) => /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex);
    Object.entries(config.colors).forEach(([key, value]) => {
        if (!isValidHex(value)) {
            warnings.push(`Invalid color for ${key}! Using default.`);
            config.colors[key] = getDefaultColor(key);
        }
    });

    // Validate animation values
    if (parseFloat(config.animations.floatDuration) < 5) {
        warnings.push("Float duration too short! Setting to 5s minimum.");
        config.animations.floatDuration = "5s";
    }

    if (config.animations.heartExplosionSize < 1 || config.animations.heartExplosionSize > 3) {
        warnings.push("Heart explosion size should be between 1 and 3! Using default.");
        config.animations.heartExplosionSize = 1.5;
    }

    // Log warnings if any
    if (warnings.length > 0) {
        console.warn("⚠️ Configuration Warnings:");
        warnings.forEach(warning => console.warn("- " + warning));
    }
}

// Default color values
function getDefaultColor(key) {
    const defaults = {
        backgroundStart: "#ffafbd",
        backgroundEnd: "#ffc3a0",
        buttonBackground: "#ff6b6b",
        buttonHover: "#ff8787",
        textColor: "#ff4757"
    };
    return defaults[key];
}

// Set page title
document.title = config.pageTitle;

// Initialize the page content when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
    // Validate configuration first
    validateConfig();

    // Set texts from config
    document.getElementById('valentineTitle').textContent = `${config.valentineName}, my love...`;
    
    // Opening hero + CTA (repurposes the first question area)
    const opening = config.opening || {};
    document.getElementById('valentineTitle').textContent = opening.title || `${config.valentineName}, my love...`;

    // Use the primary button on the first screen as the CTA that reveals the follow-up modal
    document.getElementById('question1Text').textContent = '';
    const yesBtn1El = document.getElementById('yesBtn1');
    const noBtn1El = document.getElementById('noBtn1');
    yesBtn1El.textContent = opening.cta || 'click here (no pressure)';
    yesBtn1El.onclick = showFollowUpModal; // show follow-up modal first
    // hide the secondary opening button (keeps DOM for accessibility)
    noBtn1El.style.display = 'none';
    // keep secret answer text available but hidden on opening screen
    document.getElementById('secretAnswerBtn').textContent = config.questions.first.secretAnswer;
    document.querySelector('.secret-answer').classList.add('hidden');

    // Follow-up modal logic
    function showFollowUpModal() {
        // hide any question sections and reveal the modal overlay
        document.querySelectorAll('.question-section').forEach(q => q.classList.add('hidden'));
        const overlay = document.getElementById('modalOverlay');
        const title = opening.followUpText || "I asked you earlier and you weren't tapped in so i'll ask again,";
        document.getElementById('followUpTitle').textContent = title;
        // set button text
        const cont = document.getElementById('followUpContinueBtn');
        cont.textContent = opening.followUpCTA || 'continue';
        overlay.classList.remove('hidden');
        overlay.setAttribute('aria-hidden', 'false');
        // focus the continue button for keyboard users
        setTimeout(() => cont && cont.focus(), 120);
    }

    // Called when the follow-up modal's continue button is clicked — hide follow-up modal and show question modal
    window.followUpContinue = function followUpContinue() {
        const overlay = document.getElementById('modalOverlay');
        overlay.classList.add('hidden');
        overlay.setAttribute('aria-hidden', 'true');
        // show the question modal
        showQuestionModal();
    };

    // Show the modal asking the final question
    function showQuestionModal() {
        const overlay = document.getElementById('questionModalOverlay');
        const text = config.questions.third.text;
        document.getElementById('questionModalText').textContent = text;
        document.getElementById('modalYes').textContent = config.questions.third.yesBtn;
        document.getElementById('modalNo').textContent = config.questions.third.noBtn;
        overlay.classList.remove('hidden');
        overlay.setAttribute('aria-hidden', 'false');
        // focus the Yes button
        setTimeout(() => document.getElementById('modalYes').focus(), 80);

        // Wire up modal buttons
        document.getElementById('modalYes').onclick = () => {
            overlay.classList.add('hidden');
            overlay.setAttribute('aria-hidden', 'true');
            celebrate();
        };
        const modalNo = document.getElementById('modalNo');
        // make No playful — immediate dodge on pointer/touch
        modalNo.onclick = () => moveButton(modalNo);
        modalNo.addEventListener('pointerenter', () => instantDodge(modalNo));
        modalNo.addEventListener('touchstart', (ev) => { ev.preventDefault(); instantDodge(modalNo); }, {passive:false});
    }
    
    // Set second question texts
    document.getElementById('question2Text').textContent = config.questions.second.text;
    document.getElementById('startText').textContent = config.questions.second.startText;
    document.getElementById('nextBtn').textContent = config.questions.second.nextBtn;
    
    // Set third question texts
    document.getElementById('question3Text').textContent = config.questions.third.text;
    document.getElementById('yesBtn3').textContent = config.questions.third.yesBtn;
    document.getElementById('noBtn3').textContent = config.questions.third.noBtn;

    // Make the final "No" button snappy: immediate jump on pointer/touch + early proximity dodge
    const noBtn3El = document.getElementById('noBtn3');

    // Immediate dodge for direct hover/touch/click attempts
    noBtn3El.addEventListener('pointerenter', (e) => { e.preventDefault && e.preventDefault(); instantDodge(noBtn3El); });
    noBtn3El.addEventListener('touchstart', (ev) => { ev.preventDefault(); instantDodge(noBtn3El); }, {passive: false});
    noBtn3El.addEventListener('click', (ev) => { ev.preventDefault(); instantDodge(noBtn3El); }, {passive: false});

    // Proximity-based dodge: move before the pointer reaches the button (improves perceived speed)
    function onPointerMoveForDodge(ev) {
        const rect = noBtn3El.getBoundingClientRect();
        const px = (ev.touches && ev.touches[0]) ? ev.touches[0].clientX : ev.clientX;
        const py = (ev.touches && ev.touches[0]) ? ev.touches[0].clientY : ev.clientY;
        const dx = Math.abs(px - (rect.left + rect.width/2));
        const dy = Math.abs(py - (rect.top + rect.height/2));
        const dist = Math.hypot(dx, dy);
        const threshold = Math.max(48, Math.min(120, rect.width * 1.6)); // adaptive threshold
        if (dist < threshold) instantDodge(noBtn3El);
    }
    document.addEventListener('mousemove', onPointerMoveForDodge);
    document.addEventListener('touchmove', onPointerMoveForDodge, {passive: true});

    // Faster, smaller focus dodge for keyboard users (still accessible)
    noBtn3El.addEventListener('focus', () => setTimeout(() => instantDodge(noBtn3El), 50));

    // instantDodge: visual feedback + immediate position change
    function instantDodge(button) {
        if (!button) return;
        // remove any transition so the move is immediate
        const prevTransition = button.style.transition;
        button.style.transition = 'none';

        // perform immediate position change
        moveButton(button);

        // quick visual micro-animation to show the dodge
        button.classList.add('quick-dodge');
        requestAnimationFrame(() => requestAnimationFrame(() => {
            // restore transition shortly after to keep other UI smooth
            button.style.transition = prevTransition || '';
            setTimeout(() => button.classList.remove('quick-dodge'), 220);
        }));
    }

    // Create initial floating elements
    createFloatingElements();

    // Setup music player
    setupMusicPlayer();

    // If music is enabled, show the mandatory music gate overlay that blocks interaction until music plays
    if (config.music && config.music.enabled) {
        showMusicGate();
    }

    // Show the music gate overlay and require user to play audio
    function showMusicGate() {
        const overlay = document.getElementById('musicGateOverlay');
        const playBtn = document.getElementById('musicGatePlay');
        const msg = document.getElementById('musicGateMsg');
        overlay.classList.remove('hidden');
        overlay.setAttribute('aria-hidden', 'false');
        // ensure play button focused for accessibility
        setTimeout(() => playBtn && playBtn.focus(), 120);

        // Play handler
        playBtn.onclick = async function () {
            const bgMusic = document.getElementById('bgMusic');
            const musicToggle = document.getElementById('musicToggle');
            try {
                await bgMusic.play();
                // update UI
                if (musicToggle) musicToggle.textContent = config.music.stopText || '🔇 Stop Music';
                hideMusicGate();
            } catch (err) {
                // show helpful message if play is blocked
                msg && msg.classList.remove('hidden');
                console.warn('Play prevented by browser or user settings', err);
            }
        };
    }

    function hideMusicGate() {
        const overlay = document.getElementById('musicGateOverlay');
        overlay.classList.add('hidden');
        overlay.setAttribute('aria-hidden', 'true');
        // focus main CTA so user can continue
        const mainCTA = document.getElementById('yesBtn1');
        mainCTA && mainCTA.focus();
    }
});

// Create floating hearts and bears
function createFloatingElements() {
    const container = document.querySelector('.floating-elements');
    
    // Create hearts
    config.floatingEmojis.hearts.forEach(heart => {
        const div = document.createElement('div');
        div.className = 'heart';
        div.innerHTML = heart;
        setRandomPosition(div);
        container.appendChild(div);
    });

    // Create bears
    config.floatingEmojis.bears.forEach(bear => {
        const div = document.createElement('div');
        div.className = 'bear';
        div.innerHTML = bear;
        setRandomPosition(div);
        container.appendChild(div);
    });
}

// Set random position for floating elements (touch-aware)
function setRandomPosition(element) {
    const vw = Math.max(window.innerWidth, 360);
    // keep floating elements within visible area and scale on small screens
    const left = Math.random() * 92; // percent
    element.style.left = left + 'vw';

    // reduce delays/duration slightly on mobile for snappier feel
    const isTouch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 600;
    element.style.animationDelay = (Math.random() * (isTouch ? 3 : 5)) + 's';
    element.style.animationDuration = (isTouch ? 8 : 10) + Math.random() * (isTouch ? 8 : 20) + 's';

    // scale down emoji size on small screens for less crowding
    if (isTouch) element.style.fontSize = (12 + Math.random() * 12) + 'px';
} 

// Function to show next question
function showNextQuestion(questionNumber) {
    document.querySelectorAll('.question-section').forEach(q => q.classList.add('hidden'));
    document.getElementById(`question${questionNumber}`).classList.remove('hidden');
}

// Function to move the "No" button when clicked — optimized for immediacy and reachability
function moveButton(button) {
    const isTouch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 600;
    const bw = button.offsetWidth || 100;
    const bh = button.offsetHeight || 40;

    // compute a new position that stays inside viewport and is reachable
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (isTouch) {
        // prefer nearby jumps on touch so it remains tappable but still playful
        const maxDX = Math.min(120, Math.floor(vw * 0.45));
        const maxDY = Math.min(100, Math.floor(vh * 0.28));
        const rect = button.getBoundingClientRect();
        const baseX = rect.left || vw / 2;
        const baseY = rect.top || vh / 2;
        const nx = Math.max(margin, Math.min(vw - bw - margin, Math.round(baseX + (Math.random() - 0.5) * maxDX)));
        const ny = Math.max(60, Math.min(vh - bh - margin, Math.round(baseY + (Math.random() - 0.5) * maxDY)));
        button.style.position = 'fixed';
        button.style.left = nx + 'px';
        button.style.top = ny + 'px';
    } else {
        // desktop: jump further for added playfulness
        const nx = Math.round(margin + Math.random() * (vw - bw - margin * 2));
        const ny = Math.round(80 + Math.random() * (vh - bh - 160));
        button.style.position = 'fixed';
        button.style.left = nx + 'px';
        button.style.top = ny + 'px';
    }
}   

// Love meter functionality
const loveMeter = document.getElementById('loveMeter');
const loveValue = document.getElementById('loveValue');
const extraLove = document.getElementById('extraLove');

function setInitialPosition() {
    loveMeter.value = 100;
    loveValue.textContent = 100;
    loveMeter.style.width = '100%';
}

loveMeter.addEventListener('input', () => {
    const value = parseInt(loveMeter.value);
    loveValue.textContent = value;
    
    if (value > 100) {
        extraLove.classList.remove('hidden');
        const overflowPercentage = (value - 100) / 9900;
        const extraWidth = overflowPercentage * window.innerWidth * 0.8;
        loveMeter.style.width = `calc(100% + ${extraWidth}px)`;
        loveMeter.style.transition = 'width 0.3s';
        
        // Show different messages based on the value
        if (value >= 5000) {
            extraLove.classList.add('super-love');
            extraLove.textContent = config.loveMessages.extreme;
        } else if (value > 1000) {
            extraLove.classList.remove('super-love');
            extraLove.textContent = config.loveMessages.high;
        } else {
            extraLove.classList.remove('super-love');
            extraLove.textContent = config.loveMessages.normal;
        }
    } else {
        extraLove.classList.add('hidden');
        extraLove.classList.remove('super-love');
        loveMeter.style.width = '100%';
    }
});

// Initialize love meter
window.addEventListener('DOMContentLoaded', setInitialPosition);
window.addEventListener('load', setInitialPosition);

// Celebration function (shows image + message + confetti)
function celebrate() {
    document.querySelectorAll('.question-section').forEach(q => q.classList.add('hidden'));
    const celebration = document.getElementById('celebration');
    celebration.classList.remove('hidden');

    // Show the main celebration title from config
    document.getElementById('celebrationTitle').textContent = config.celebration.title;

    // Show the user's requested little message exactly as provided
    document.getElementById('celebrationMessage').textContent = "i knew you love me";
    document.getElementById('celebrationEmojis').textContent = config.celebration.emojis;

    // Try to show an image named `Yes.jpg` (project root) — fallback to bundled SVG if not present
    const existingImg = document.querySelector('.yes-image');
    if (existingImg) existingImg.remove();

    const img = document.createElement('img');
    img.className = 'yes-image';
    img.alt = 'Yes ❤️';
    // prefer uploaded asset (user supplied). per user request, no SVG fallback — use assets/Yes.jpg
    img.src = 'assets/Yes.jpg';
    img.addEventListener('error', () => {
        console.warn('Celebration image failed to load: assets/Yes.jpg');
        img.remove();
    });

    celebration.insertBefore(img, celebration.firstChild);

    // Confetti + heart explosion
    launchConfetti();
    createHeartExplosion();
}

// Lightweight confetti (creates falling colorful pieces) — mobile-aware & respects reduced-motion
function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 600;
    const count = isTouch ? 16 : 40;
    const colors = ['#ff6b6b','#ffd166','#6bf0c3','#a29bfe','#ff9ff3'];
    for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'confetti';
        el.style.width = isTouch ? '8px' : '10px';
        el.style.height = isTouch ? '11px' : '14px';
        el.style.background = colors[Math.floor(Math.random()*colors.length)];
        el.style.left = Math.random() * 100 + 'vw';
        el.style.animationDelay = (Math.random() * (isTouch ? 0.4 : 0.6)) + 's';
        document.body.appendChild(el);
        // remove after animation
        setTimeout(() => el.remove(), 2200 + Math.random()*800);
    }
} 

// Create heart explosion animation
function createHeartExplosion() {
    for (let i = 0; i < 50; i++) {
        const heart = document.createElement('div');
        const randomHeart = config.floatingEmojis.hearts[Math.floor(Math.random() * config.floatingEmojis.hearts.length)];
        heart.innerHTML = randomHeart;
        heart.className = 'heart';
        document.querySelector('.floating-elements').appendChild(heart);
        setRandomPosition(heart);
    }
}

// Music Player Setup
function setupMusicPlayer() {
    const musicControls = document.getElementById('musicControls');
    const musicToggle = document.getElementById('musicToggle');
    const bgMusic = document.getElementById('bgMusic');
    const musicSource = document.getElementById('musicSource');

    // Only show controls if music is enabled in config
    if (!config.music.enabled) {
        musicControls.style.display = 'none';
        return;
    }

    // Set music source and volume
    musicSource.src = config.music.musicUrl;
    bgMusic.volume = config.music.volume || 0.5;
    bgMusic.load();

    // Try autoplay if enabled
    if (config.music.autoplay) {
        const playPromise = bgMusic.play();
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                console.log("Autoplay prevented by browser");
                musicToggle.textContent = config.music.startText;
            });
        }
    }

    // Toggle music on button click
    musicToggle.addEventListener('click', () => {
        if (bgMusic.paused) {
            bgMusic.play();
            musicToggle.textContent = config.music.stopText;
        } else {
            bgMusic.pause();
            musicToggle.textContent = config.music.startText;
        }
    });
} 

/* Ensure any image added to #celebration is responsive on small screens */
(function ensureResponsiveCelebrationImage() {
  const target = document.getElementById('celebration');
  if (!target) return;

  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType === 1) {
          // if an <img> is injected, make it responsive
          if (node.tagName === 'IMG') node.classList.add('responsive');
          // if container with an image is injected, adjust its images
          node.querySelectorAll && node.querySelectorAll('img').forEach(img => img.classList.add('responsive'));
        }
      }
    }
  });

  observer.observe(target, { childList: true, subtree: true });

  // also make any existing images responsive
  target.querySelectorAll && target.querySelectorAll('img').forEach(img => img.classList.add('responsive'));
})();
