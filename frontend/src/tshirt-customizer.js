/**
 * BO Custom T-Shirts & Sportswear - T-Shirt Canvas Customizer
 * Handles rendering the interactive vector t-shirt, custom text, and custom logos
 */
export class TShirtCustomizer {
  constructor(canvasId, options = {}) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) {
      console.error(`Canvas with id "${canvasId}" not found.`);
      return;
    }
    this.ctx = this.canvas.getContext('2d');
    
    // Customizer State
    this.state = {
      shirtColor: options.shirtColor || '#1E293B', // Default Slate Dark
      side: 'front', // 'front' or 'back'
      textColor: '#FFFFFF',
      textValue: 'KP SPORTS 07',
      textFont: 'Impact',
      textSize: 28,
      textX: 200,
      textY: 180,
      logoImage: null,
      logoScale: 0.5,
      logoX: 200,
      logoY: 230,
      selectedElement: null, // 'text' | 'logo' | null
    };

    // UI Callback
    this.onChangeCallback = options.onChange || null;

    // Interaction vars
    this.isDragging = false;
    this.dragStart = { x: 0, y: 0 };
    this.elementStart = { x: 0, y: 0 };

    this.init();
  }

  init() {
    this.resizeCanvas();
    this.setupEventListeners();
    this.render();
  }

  resizeCanvas() {
    // Keep canvas square and responsive
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const size = Math.min(rect.width || 400, 400);
    this.canvas.width = size;
    this.canvas.height = size;
  }

  setState(newState) {
    this.state = { ...this.state, ...newState };
    this.render();
    if (this.onChangeCallback) {
      this.onChangeCallback(this.state);
    }
  }

  setLogo(fileOrUrl) {
    if (typeof fileOrUrl === 'string') {
      const img = new Image();
      img.onload = () => {
        this.setState({ logoImage: img });
      };
      img.src = fileOrUrl;
    } else if (fileOrUrl instanceof File) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          this.setState({ logoImage: img });
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(fileOrUrl);
    }
  }

  removeLogo() {
    this.setState({ logoImage: null });
  }

  // Draw T-Shirt vector silhouette and fabric shading
  drawTShirt() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Center and scale elements to canvas size
    ctx.save();
    ctx.scale(w / 400, h / 400);

    // 1. Draw Inner Neck Shadow/Background (creates depth)
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(170, 95);
    ctx.quadraticCurveTo(200, 75, 230, 95);
    ctx.quadraticCurveTo(200, 110, 170, 95);
    ctx.fill();

    // 2. Draw Main T-Shirt Path
    ctx.fillStyle = this.state.shirtColor;
    ctx.beginPath();
    // Shoulder Left
    ctx.moveTo(130, 80);
    // Neck Collar Curve Left
    ctx.quadraticCurveTo(150, 75, 170, 95);
    // Collar Front Dip
    if (this.state.side === 'front') {
      ctx.quadraticCurveTo(200, 115, 230, 95);
    } else {
      ctx.quadraticCurveTo(200, 98, 230, 95); // High collar for back
    }
    // Neck Collar Curve Right
    ctx.quadraticCurveTo(250, 75, 270, 80);
    // Right Shoulder and Sleeve
    ctx.lineTo(345, 115);
    ctx.lineTo(315, 170);
    ctx.lineTo(275, 150);
    // Right Body Hem
    ctx.lineTo(275, 360);
    // Bottom Curve
    ctx.quadraticCurveTo(200, 368, 125, 360);
    // Left Body Hem
    ctx.lineTo(125, 150);
    // Left Sleeve
    ctx.lineTo(85, 170);
    ctx.lineTo(55, 115);
    // Back to Shoulder
    ctx.closePath();
    ctx.fill();

    // 3. Add Premium Realism - Folds, Shadows & Details
    // Side Seams (subtle inner shadows)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.lineWidth = 1.5;
    
    // Left sleeve seam
    ctx.beginPath();
    ctx.moveTo(125, 150);
    ctx.lineTo(110, 95);
    ctx.stroke();

    // Right sleeve seam
    ctx.beginPath();
    ctx.moveTo(275, 150);
    ctx.lineTo(290, 95);
    ctx.stroke();

    // 4. Fabric Shading (creases and creases gradients)
    // Left Side shadow
    let leftGrd = ctx.createLinearGradient(125, 200, 170, 200);
    leftGrd.addColorStop(0, 'rgba(0,0,0,0.15)');
    leftGrd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leftGrd;
    ctx.beginPath();
    ctx.moveTo(125, 150);
    ctx.lineTo(125, 360);
    ctx.lineTo(165, 360);
    ctx.lineTo(165, 150);
    ctx.closePath();
    ctx.fill();

    // Right Side shadow
    let rightGrd = ctx.createLinearGradient(275, 200, 230, 200);
    rightGrd.addColorStop(0, 'rgba(0,0,0,0.15)');
    rightGrd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rightGrd;
    ctx.beginPath();
    ctx.moveTo(275, 150);
    ctx.lineTo(275, 360);
    ctx.lineTo(235, 360);
    ctx.lineTo(235, 150);
    ctx.closePath();
    ctx.fill();

    // Under-collar shadow
    let collarShadow = ctx.createRadialGradient(200, 100, 5, 200, 120, 40);
    collarShadow.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
    collarShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = collarShadow;
    ctx.beginPath();
    ctx.arc(200, 110, 60, 0, Math.PI, false);
    ctx.fill();

    // Collar Stitch Rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    if (this.state.shirtColor === '#FFFFFF' || this.state.shirtColor === '#f8fafc') {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(168, 97);
    if (this.state.side === 'front') {
      ctx.quadraticCurveTo(200, 117, 232, 97);
    } else {
      ctx.quadraticCurveTo(200, 100, 232, 97);
    }
    ctx.stroke();

    ctx.restore();
  }

  // Draw custom elements (Text & Logo)
  drawCustomElements() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    
    // Scale position coordinates based on canvas size
    const scale = w / 400;

    // 1. Draw Logo
    if (this.state.logoImage) {
      const img = this.state.logoImage;
      const aspect = img.height / img.width;
      const logoW = 120 * this.state.logoScale * scale;
      const logoH = logoW * aspect;
      
      const x = this.state.logoX * scale - logoW / 2;
      const y = this.state.logoY * scale - logoH / 2;

      ctx.save();
      // Draw logo
      ctx.drawImage(img, x, y, logoW, logoH);

      // Draw bounding box if selected
      if (this.state.selectedElement === 'logo') {
        ctx.strokeStyle = '#F59E0B'; // Amber glow
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x - 4, y - 4, logoW + 8, logoH + 8);
        
        // Label handle
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(x + logoW / 2 - 25, y - 18, 50, 14);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '9px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('LOGO', x + logoW / 2, y - 8);
      }
      ctx.restore();
    }

    // 2. Draw Custom Text
    if (this.state.textValue.trim() !== '') {
      ctx.save();
      const fontSize = this.state.textSize * scale;
      ctx.font = `bold ${fontSize}px ${this.state.textFont}`;
      ctx.fillStyle = this.state.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const x = this.state.textX * scale;
      const y = this.state.textY * scale;

      // Drop shadow/stroke for readability on same-colored shirts
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 3;
      ctx.strokeText(this.state.textValue, x, y);
      ctx.fillText(this.state.textValue, x, y);

      // Draw bounding box if selected
      if (this.state.selectedElement === 'text') {
        const textMetrics = ctx.measureText(this.state.textValue);
        const textW = textMetrics.width;
        const textH = fontSize;

        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x - textW / 2 - 6, y - textH / 2 - 4, textW + 12, textH + 8);

        // Label handle
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(x - 25, y - textH / 2 - 18, 50, 14);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '9px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('TEXT', x, y - textH / 2 - 8);
      }
      ctx.restore();
    }
  }

  render() {
    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Draw shirt first
    this.drawTShirt();
    
    // Draw logo & text overlay
    this.drawCustomElements();
  }

  // Event Listeners for Drag-and-Drop
  setupEventListeners() {
    // Bind mouse events
    this.canvas.addEventListener('mousedown', (e) => this.onStart(e));
    this.canvas.addEventListener('mousemove', (e) => this.onMove(e));
    window.addEventListener('mouseup', () => this.onEnd());

    // Bind touch events
    this.canvas.addEventListener('touchstart', (e) => this.onStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', (e) => this.onMove(e), { passive: false });
    window.addEventListener('touchend', () => this.onEnd());

    // Auto-resize on window resize
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      this.render();
    });
  }

  // Get mouse/touch position relative to canvas
  getMousePos(evt) {
    const rect = this.canvas.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;

    const scaleX = 400 / rect.width;
    const scaleY = 400 / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  // Check if click hits the custom text
  hitTestText(pos) {
    if (this.state.textValue.trim() === '') return false;
    
    const ctx = this.ctx;
    const scale = this.canvas.width / 400;
    
    ctx.save();
    ctx.font = `bold ${this.state.textSize * scale}px ${this.state.textFont}`;
    const textMetrics = ctx.measureText(this.state.textValue);
    const textW = textMetrics.width / scale;
    const textH = this.state.textSize;
    ctx.restore();

    const dx = Math.abs(pos.x - this.state.textX);
    const dy = Math.abs(pos.y - this.state.textY);

    return dx < (textW / 2 + 10) && dy < (textH / 2 + 10);
  }

  // Check if click hits the logo
  hitTestLogo(pos) {
    if (!this.state.logoImage) return false;

    const img = this.state.logoImage;
    const aspect = img.height / img.width;
    const logoW = 120 * this.state.logoScale;
    const logoH = logoW * aspect;

    const dx = Math.abs(pos.x - this.state.logoX);
    const dy = Math.abs(pos.y - this.state.logoY);

    return dx < (logoW / 2 + 10) && dy < (logoH / 2 + 10);
  }

  onStart(e) {
    // Prevent default touch scrolling inside canvas
    if (e.cancelable) e.preventDefault();

    const pos = this.getMousePos(e);
    
    // Check text first
    if (this.hitTestText(pos)) {
      this.setState({ selectedElement: 'text' });
      this.isDragging = true;
      this.dragStart = { ...pos };
      this.elementStart = { x: this.state.textX, y: this.state.textY };
    } 
    // Check logo next
    else if (this.hitTestLogo(pos)) {
      this.setState({ selectedElement: 'logo' });
      this.isDragging = true;
      this.dragStart = { ...pos };
      this.elementStart = { x: this.state.logoX, y: this.state.logoY };
    } 
    // Clicked background - deselect
    else {
      this.setState({ selectedElement: null });
    }
  }

  onMove(e) {
    if (!this.isDragging || !this.state.selectedElement) return;

    if (e.cancelable) e.preventDefault();
    const pos = this.getMousePos(e);
    const dx = pos.x - this.dragStart.x;
    const dy = pos.y - this.dragStart.y;

    // Keep items bounded within the core printing area of the shirt (roughly x: 130-270, y: 120-330)
    let newX = Math.max(120, Math.min(280, this.elementStart.x + dx));
    let newY = Math.max(110, Math.min(340, this.elementStart.y + dy));

    if (this.state.selectedElement === 'text') {
      this.setState({ textX: newX, textY: newY });
    } else if (this.state.selectedElement === 'logo') {
      this.setState({ logoX: newX, logoY: newY });
    }
  }

  onEnd() {
    this.isDragging = false;
  }

  // Export current canvas image as base64 data URL
  exportImage() {
    // Return base64 URL
    return this.canvas.toDataURL('image/png');
  }
}
