export function fireCursor(options) {
  const possibleEmoji = (options && options.emoji) || ["🔥", "💥"];
  let hasWrapperEl = options && options.element;
  let element = hasWrapperEl || document.body;

  let width = window.innerWidth;
  let height = window.innerHeight;
  const cursor = { x: width / 2, y: width / 2 };
  const lastPos = { x: width / 2, y: width / 2 };
  let lastTimestamp = 0;
  const particles = [];
  const canvImages = [];
  let canvas, context, animationFrame;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  // Re-initialise or destroy the cursor when the prefers-reduced-motion setting changes
  prefersReducedMotion.onchange = () => {
    if (prefersReducedMotion.matches) {
      destroy();
    } else {
      init();
    }
  };

  function init() {
    // Don't show the cursor trail if the user has prefers-reduced-motion enabled
    if (prefersReducedMotion.matches) {
      console.log(
        "This browser has prefers reduced motion turned on, so the cursor did not init"
      );
      return false;
    }

    canvas = document.createElement("canvas");
    context = canvas.getContext("2d");

    canvas.style.top = "0px";
    canvas.style.left = "0px";
    canvas.style.pointerEvents = "none";

    if (hasWrapperEl) {
      canvas.style.position = "absolute";
      element.appendChild(canvas);
      canvas.width = element.clientWidth;
      canvas.height = element.clientHeight;
    } else {
      canvas.style.position = "fixed";
      document.body.appendChild(canvas);
      canvas.width = width;
      canvas.height = height;
    }

    context.font = "21px serif";
    context.textBaseline = "middle";
    context.textAlign = "center";

    possibleEmoji.forEach((emoji) => {
      let measurements = context.measureText(emoji);
      let bgCanvas = document.createElement("canvas");
      let bgContext = bgCanvas.getContext("2d");

      bgCanvas.width = measurements.width;
      bgCanvas.height = measurements.actualBoundingBoxAscent * 3;

      bgContext.textAlign = "center";
      bgContext.font = "21px serif";
      bgContext.textBaseline = "middle";
      bgContext.fillText(
        emoji,
        bgCanvas.width / 2,
        measurements.actualBoundingBoxAscent
      );

      canvImages.push(bgCanvas);
    });

    bindEvents();
    loop();
  }

  // Bind events that are needed
  function bindEvents() {
    element.addEventListener("mousemove", onMouseMove, { passive: true });
    element.addEventListener("touchmove", onTouchMove, { passive: true });
    element.addEventListener("touchstart", onTouchMove, { passive: true });
    window.addEventListener("resize", onWindowResize);
  }

  function onWindowResize(e) {
    width = window.innerWidth;
    height = window.innerHeight;

    if (hasWrapperEl) {
      canvas.width = element.clientWidth;
      canvas.height = element.clientHeight;
    } else {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function onTouchMove(e) {
    if (e.touches.length > 0) {
      for (let i = 0; i < e.touches.length; i++) {
        addParticle(
          e.touches[i].clientX,
          e.touches[i].clientY,
          canvImages[Math.floor(Math.random() * canvImages.length)]
        );
      }
    }
  }

  function onMouseMove(e) {
    // Dont run too fast
    if (e.timeStamp - lastTimestamp < 16) {
      return;
    }

    window.requestAnimationFrame(() => {
      if (hasWrapperEl) {
        const boundingRect = element.getBoundingClientRect();
        cursor.x = e.clientX - boundingRect.left;
        cursor.y = e.clientY - boundingRect.top;
      } else {
        cursor.x = e.clientX;
        cursor.y = e.clientY;
      }

      const distBetweenPoints = Math.hypot(
        cursor.x - lastPos.x,
        cursor.y - lastPos.y
      );

      if (distBetweenPoints > 1) {
        addParticle(
          cursor.x,
          cursor.y,
          canvImages[Math.floor(Math.random() * possibleEmoji.length)]
        );

        lastPos.x = cursor.x;
        lastPos.y = cursor.y;
        lastTimestamp = e.timeStamp;
      }
    });
  }

  function addParticle(x, y, img) {
    particles.push(new Particle(x, y, img));
  }

  function updateParticles() {
    if (particles.length == 0) {
      return;
    }

    context.clearRect(0, 0, width, height);

    // Update
    for (let i = 0; i < particles.length; i++) {
      particles[i].update(context);
    }

    // Remove dead particles
    for (let i = particles.length - 1; i >= 0; i--) {
      if (particles[i].lifeSpan < 0) {
        particles.splice(i, 1);
      }
    }

    if (particles.length == 0) {
      context.clearRect(0, 0, width, height);
    }
  }

  function loop() {
    updateParticles();
    animationFrame = requestAnimationFrame(loop);
  }

  function destroy() {
    canvas.remove();
    cancelAnimationFrame(animationFrame);
    element.removeEventListener("mousemove", onMouseMove);
    element.removeEventListener("touchmove", onTouchMove);
    element.removeEventListener("touchstart", onTouchMove);
    window.addEventListener("resize", onWindowResize);
  }

  /**
   * Particles
   */

  function Particle(x, y, canvasItem) {
    const lifeSpan = Math.floor(Math.random() * 40 + 20); // Shorter lifespan for faster movement
    this.initialLifeSpan = lifeSpan;
    this.lifeSpan = lifeSpan;

    // More energetic initial velocity, mainly upward with some spread
    this.velocity = {
      x: (Math.random() - 0.5) * 2, // Horizontal spread
      y: -Math.random() * 2 - 1.5, // Upward velocity
    };

    this.position = { x: x, y: y };
    this.canv = canvasItem;
    this.angle = Math.random() * Math.PI * 2; // Random angle for movement
    this.rotationSpeed = (Math.random() - 0.5) * 0.2; // Rotation effect

    this.update = function (context) {
      // Add swirling effect
      this.angle += this.rotationSpeed;

      // Update position with sine wave movement for flickering
      this.position.x += this.velocity.x + Math.sin(this.angle) * 0.2;
      this.position.y += this.velocity.y;

      // Gradual slowdown of upward movement
      this.velocity.y += 0.05; // Reduced gravity for more floating effect

      // Add some horizontal drift
      this.velocity.x *= 0.99;

      // Random flickering effect
      const flicker = 0.8 + Math.random() * 0.4;

      this.lifeSpan--;

      // Scale calculation with flickering
      const scale = Math.max(this.lifeSpan / this.initialLifeSpan, 0) * flicker;

      // Add some turbulence
      const turbulence = Math.sin(this.position.y * 0.1) * 0.5;
      this.position.x += turbulence;

      // Draw the particle with rotation
      context.save();
      context.translate(this.position.x, this.position.y);
      context.rotate(this.angle);
      context.globalAlpha = scale;
      context.drawImage(
        this.canv,
        -(this.canv.width / 2) * scale,
        -(this.canv.height / 2) * scale,
        this.canv.width * scale,
        this.canv.height * scale
      );
      context.restore();
    };
  }

  init();

  return {
    destroy: destroy,
  };
}
