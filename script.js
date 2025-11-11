class PhotoboothApp {
  constructor() {
    this.video = document.getElementById('video');
    this.canvas = document.getElementById('canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // App state
    this.stream = null;
    this.currentMode = 'single';
    this.currentFrame = 'none';
    this.currentFilter = 'none';
    this.isCapturing = false;
    this.photos = JSON.parse(localStorage.getItem('photobooth-photos') || '[]');
    this.facingMode = 'user'; // 'user' or 'environment'
    this.stripPhotos = [];
    this.gifFrames = [];
    
    // Settings
    this.settings = {
      sound: true,
      countdownTime: 3,
      photoQuality: 0.9
    };
    
    // Audio elements
    this.shutterSound = document.getElementById('shutterSound');
    this.countdownSound = document.getElementById('countdownSound');
    
    this.init();
  }
  
  async init() {
    try {
      await this.setupCamera();
      this.setupEventListeners();
      this.loadSettings();
      this.renderGallery();
      console.log('📸 Photobooth initialized successfully!');
    } catch (error) {
      console.error('Failed to initialize photobooth:', error);
      this.showError('Không thể khởi tạo camera. Vui lòng kiểm tra quyền truy cập camera.');
    }
  }
  
  async setupCamera() {
    try {
      const constraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: this.facingMode
        },
        audio: false
      };
      
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.video.srcObject = this.stream;
      
      // Wait for video to be ready
      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => {
          this.setupCanvas();
          resolve();
        };
      });
      
    } catch (error) {
      console.error('Camera setup failed:', error);
      throw error;
    }
  }
  
  setupCanvas() {
    const rect = this.video.getBoundingClientRect();
    this.canvas.width = this.video.videoWidth || 1280;
    this.canvas.height = this.video.videoHeight || 720;
  }
  
  setupEventListeners() {
    // Camera controls
    document.getElementById('captureBtn').addEventListener('click', () => this.handleCapture());
    document.getElementById('retakeBtn').addEventListener('click', () => this.handleRetake());
    document.getElementById('flipCamera').addEventListener('click', () => this.flipCamera());
    
    // Mode selection
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.setMode(e.target.dataset.mode));
    });
    
    // Frame selection
    document.querySelectorAll('.frame-option').forEach(option => {
      option.addEventListener('click', (e) => {
        const frame = e.currentTarget.dataset.frame;
        this.setFrame(frame);
      });
    });
    
    // Filter selection
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
    });
    
    // Sticker controls
    document.getElementById('addTextBtn').addEventListener('click', () => this.addText());
    document.querySelectorAll('.sticker-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.addSticker(e.target.dataset.sticker));
    });
    
    // Modal controls
    document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
    document.getElementById('galleryBtn').addEventListener('click', () => this.openGallery());
    document.getElementById('closePreview').addEventListener('click', () => this.closePreview());
    document.getElementById('closeGallery').addEventListener('click', () => this.closeGallery());
    document.getElementById('closeSettings').addEventListener('click', () => this.closeSettings());
    
    // Preview actions
    document.getElementById('downloadBtn').addEventListener('click', () => this.downloadPhoto());
    document.getElementById('shareBtn').addEventListener('click', () => this.sharePhoto());
    document.getElementById('printBtn').addEventListener('click', () => this.printPhoto());
    
    // Settings
    document.getElementById('soundToggle').addEventListener('change', (e) => {
      this.settings.sound = e.target.checked;
      this.saveSettings();
    });
    
    document.getElementById('countdownTime').addEventListener('change', (e) => {
      this.settings.countdownTime = parseInt(e.target.value);
      this.saveSettings();
    });
    
    document.getElementById('photoQuality').addEventListener('change', (e) => {
      this.settings.photoQuality = parseFloat(e.target.value);
      this.saveSettings();
    });
    
    // Close modals on backdrop click
    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
        }
      });
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !this.isCapturing) {
        e.preventDefault();
        this.handleCapture();
      }
      if (e.code === 'Escape') {
        this.closeAllModals();
      }
    });
  }
  
  async handleCapture() {
    if (this.isCapturing) return;
    
    this.isCapturing = true;
    
    try {
      switch (this.currentMode) {
        case 'single':
          await this.captureSingle();
          break;
        case 'strip':
          await this.captureStrip();
          break;
        case 'gif':
          await this.captureGif();
          break;
      }
    } catch (error) {
      console.error('Capture failed:', error);
      this.showError('Chụp ảnh thất bại. Vui lòng thử lại.');
    } finally {
      this.isCapturing = false;
    }
  }
  
  async captureSingle() {
    await this.countdown();
    const photo = this.takePhoto();
    this.savePhoto(photo);
    this.showPreview(photo);
  }
  
  async captureStrip() {
    this.stripPhotos = [];
    const stripCount = 4;
    
    for (let i = 0; i < stripCount; i++) {
      await this.countdown(`${i + 1}/${stripCount}`);
      const photo = this.takePhoto();
      this.stripPhotos.push(photo);
      
      if (i < stripCount - 1) {
        await this.wait(2000); // 2 second break between shots
      }
    }
    
    const stripPhoto = this.createPhotoStrip(this.stripPhotos);
    this.savePhoto(stripPhoto);
    this.showPreview(stripPhoto);
  }
  
  async captureGif() {
    this.gifFrames = [];
    const frameCount = 6;
    
    await this.countdown('GIF');
    
    for (let i = 0; i < frameCount; i++) {
      const photo = this.takePhoto();
      this.gifFrames.push(photo);
      await this.wait(200); // Quick succession for GIF effect
    }
    
    // For now, save the last frame as a static image
    // In a production app, you'd generate an actual GIF
    const gifPreview = this.gifFrames[this.gifFrames.length - 1];
    this.savePhoto(gifPreview, 'gif');
    this.showPreview(gifPreview);
  }
  
  async countdown(text = null) {
    const overlay = document.getElementById('countdownOverlay');
    const number = overlay.querySelector('.countdown-number');
    
    overlay.style.display = 'flex';
    
    if (text) {
      number.textContent = text;
      if (this.settings.sound) {
        this.countdownSound.currentTime = 0;
        this.countdownSound.play().catch(() => {});
      }
      await this.wait(1000);
    } else {
      for (let i = this.settings.countdownTime; i > 0; i--) {
        number.textContent = i;
        number.style.animation = 'none';
        number.offsetHeight; // Trigger reflow
        number.style.animation = 'countdownPulse 1s ease-in-out';
        
        if (this.settings.sound) {
          this.countdownSound.currentTime = 0;
          this.countdownSound.play().catch(() => {});
        }
        
        await this.wait(1000);
      }
    }
    
    overlay.style.display = 'none';
  }
  
  takePhoto() {
    // Setup canvas dimensions
    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;
    
    // Apply current filter
    this.ctx.filter = this.getFilterCSS();
    
    // Draw video frame
    this.ctx.drawImage(this.video, 0, 0);
    
    // Apply frame overlay if selected
    if (this.currentFrame !== 'none') {
      this.applyFrame();
    }
    
    // Flash effect
    this.showFlash();
    
    // Play shutter sound
    if (this.settings.sound) {
      this.shutterSound.currentTime = 0;
      this.shutterSound.play().catch(() => {});
    }
    
    // Convert to data URL
    const dataURL = this.canvas.toDataURL('image/jpeg', this.settings.photoQuality);
    
    return {
      id: Date.now() + Math.random(),
      dataURL,
      timestamp: new Date().toISOString(),
      mode: this.currentMode,
      frame: this.currentFrame,
      filter: this.currentFilter
    };
  }
  
  createPhotoStrip(photos) {
    const stripCanvas = document.createElement('canvas');
    const stripCtx = stripCanvas.getContext('2d');
    
    const photoWidth = 400;
    const photoHeight = 300;
    const spacing = 20;
    const borderWidth = 40;
    
    stripCanvas.width = photoWidth + (borderWidth * 2);
    stripCanvas.height = (photoHeight * photos.length) + (spacing * (photos.length - 1)) + (borderWidth * 2);
    
    // White background
    stripCtx.fillStyle = 'white';
    stripCtx.fillRect(0, 0, stripCanvas.width, stripCanvas.height);
    
    // Draw photos
    photos.forEach((photo, index) => {
      const img = new Image();
      img.onload = () => {
        const y = borderWidth + (index * (photoHeight + spacing));
        stripCtx.drawImage(img, borderWidth, y, photoWidth, photoHeight);
      };
      img.src = photo.dataURL;
    });
    
    return {
      id: Date.now() + Math.random(),
      dataURL: stripCanvas.toDataURL('image/jpeg', this.settings.photoQuality),
      timestamp: new Date().toISOString(),
      mode: 'strip',
      frame: this.currentFrame,
      filter: this.currentFilter
    };
  }
  
  applyFrame() {
    const frameCanvas = document.createElement('canvas');
    const frameCtx = frameCanvas.getContext('2d');
    
    frameCanvas.width = this.canvas.width;
    frameCanvas.height = this.canvas.height;
    
    switch (this.currentFrame) {
      case 'polaroid':
        this.drawPolaroidFrame(frameCtx, frameCanvas.width, frameCanvas.height);
        break;
      case 'vintage':
        this.drawVintageFrame(frameCtx, frameCanvas.width, frameCanvas.height);
        break;
      case 'wedding':
        this.drawWeddingFrame(frameCtx, frameCanvas.width, frameCanvas.height);
        break;
    }
    
    // Composite frame onto photo
    this.ctx.drawImage(frameCanvas, 0, 0);
  }
  
  drawPolaroidFrame(ctx, width, height) {
    const borderSize = 40;
    const bottomBorder = 120;
    
    // White border
    ctx.fillStyle = 'white';
    ctx.fillRect(0, height - bottomBorder, width, bottomBorder);
    ctx.fillRect(0, 0, borderSize, height);
    ctx.fillRect(width - borderSize, 0, borderSize, height);
    ctx.fillRect(0, 0, width, borderSize);
    
    // Shadow effect
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(borderSize, height - 10, width - (borderSize * 2), 10);
  }
  
  drawVintageFrame(ctx, width, height) {
    const borderSize = 30;
    
    // Create gradient border
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#8B4513');
    gradient.addColorStop(1, '#DAA520');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, borderSize);
    ctx.fillRect(0, height - borderSize, width, borderSize);
    ctx.fillRect(0, 0, borderSize, height);
    ctx.fillRect(width - borderSize, 0, borderSize, height);
    
    // Corner decorations
    ctx.fillStyle = '#DAA520';
    ctx.fillRect(0, 0, borderSize * 2, borderSize * 2);
    ctx.fillRect(width - borderSize * 2, 0, borderSize * 2, borderSize * 2);
    ctx.fillRect(0, height - borderSize * 2, borderSize * 2, borderSize * 2);
    ctx.fillRect(width - borderSize * 2, height - borderSize * 2, borderSize * 2, borderSize * 2);
  }
  
  drawWeddingFrame(ctx, width, height) {
    const borderSize = 50;
    
    // Pink gradient border
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#FFD1DC');
    gradient.addColorStop(1, '#FFB6C1');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, borderSize);
    ctx.fillRect(0, height - borderSize, width, borderSize);
    ctx.fillRect(0, 0, borderSize, height);
    ctx.fillRect(width - borderSize, 0, borderSize, height);
    
    // Heart decorations in corners
    ctx.fillStyle = '#FF69B4';
    ctx.font = `${borderSize * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('♥', borderSize / 2, borderSize * 0.7);
    ctx.fillText('♥', width - borderSize / 2, borderSize * 0.7);
    ctx.fillText('♥', borderSize / 2, height - borderSize * 0.3);
    ctx.fillText('♥', width - borderSize / 2, height - borderSize * 0.3);
  }
  
  getFilterCSS() {
    const filters = {
      'none': 'none',
      'bw': 'grayscale(100%)',
      'sepia': 'sepia(100%)',
      'vintage': 'sepia(50%) contrast(1.2) brightness(1.1)',
      'warm': 'hue-rotate(15deg) saturate(1.3) brightness(1.1)'
    };
    
    return filters[this.currentFilter] || 'none';
  }
  
  showFlash() {
    const flash = document.getElementById('flashEffect');
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 300);
  }
  
  savePhoto(photo, type = 'photo') {
    this.photos.unshift(photo);
    localStorage.setItem('photobooth-photos', JSON.stringify(this.photos));
    console.log(`📸 ${type} saved:`, photo.id);
  }
  
  showPreview(photo) {
    const modal = document.getElementById('previewModal');
    const image = document.getElementById('previewImage');
    
    image.src = photo.dataURL;
    modal.classList.add('active');
    
    // Store current photo for actions
    this.currentPreviewPhoto = photo;
  }
  
  closePreview() {
    document.getElementById('previewModal').classList.remove('active');
  }
  
  downloadPhoto() {
    if (!this.currentPreviewPhoto) return;
    
    const link = document.createElement('a');
    link.download = `photobooth-${Date.now()}.jpg`;
    link.href = this.currentPreviewPhoto.dataURL;
    link.click();
  }
  
  async sharePhoto() {
    if (!this.currentPreviewPhoto) return;
    
    if (navigator.share) {
      try {
        // Convert data URL to blob for sharing
        const response = await fetch(this.currentPreviewPhoto.dataURL);
        const blob = await response.blob();
        const file = new File([blob], 'photobooth-photo.jpg', { type: 'image/jpeg' });
        
        await navigator.share({
          title: 'Ảnh từ Photobooth',
          files: [file]
        });
      } catch (error) {
        console.error('Share failed:', error);
        this.fallbackShare();
      }
    } else {
      this.fallbackShare();
    }
  }
  
  fallbackShare() {
    // Generate QR code for sharing
    const qrContainer = document.getElementById('qrCode');
    const photoUrl = this.currentPreviewPhoto.dataURL;
    
    // Simple QR code placeholder (in production, use a QR library)
    qrContainer.innerHTML = `
      <h4>Quét mã QR để tải ảnh</h4>
      <div style="width: 200px; height: 200px; background: #f0f0f0; display: flex; align-items: center; justify-content: center; margin: 1rem auto; border-radius: 12px;">
        <span style="font-size: 3rem;">📱</span>
      </div>
      <p style="font-size: 0.9rem; color: #666;">QR code sẽ được tạo trong phiên bản production</p>
    `;
    
    qrContainer.style.display = 'block';
  }
  
  printPhoto() {
    if (!this.currentPreviewPhoto) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head><title>In ảnh Photobooth</title></head>
        <body style="margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh;">
          <img src="${this.currentPreviewPhoto.dataURL}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }
  
  async flipCamera() {
    try {
      this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
      
      // Stop current stream
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
      }
      
      // Setup new camera
      await this.setupCamera();
      
      console.log(`📱 Camera flipped to: ${this.facingMode}`);
    } catch (error) {
      console.error('Failed to flip camera:', error);
      this.showError('Không thể chuyển đổi camera');
    }
  }
  
  handleRetake() {
    // Reset any current capture state
    this.stripPhotos = [];
    this.gifFrames = [];
    this.closePreview();
  }
  
  setMode(mode) {
    this.currentMode = mode;
    
    // Update UI
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    
    console.log(`📷 Mode set to: ${mode}`);
  }
  
  setFrame(frame) {
    this.currentFrame = frame;
    
    // Update UI
    document.querySelectorAll('.frame-option').forEach(option => {
      option.classList.toggle('active', option.dataset.frame === frame);
    });
    
    // Update frame overlay
    const overlay = document.getElementById('frameOverlay');
    overlay.className = `frame-overlay frame-${frame}`;
    
    console.log(`🖼️ Frame set to: ${frame}`);
  }
  
  setFilter(filter) {
    this.currentFilter = filter;
    
    // Update UI
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    
    // Apply filter to video preview
    this.video.className = `filter-${filter}`;
    
    console.log(`🎨 Filter set to: ${filter}`);
  }
  
  addSticker(sticker) {
    // Create draggable sticker element
    const stickerEl = document.createElement('div');
    stickerEl.textContent = sticker;
    stickerEl.style.cssText = `
      position: absolute;
      font-size: 3rem;
      cursor: move;
      user-select: none;
      z-index: 10;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    `;
    
    // Add to camera container
    document.querySelector('.camera-container').appendChild(stickerEl);
    
    // Make draggable
    this.makeDraggable(stickerEl);
    
    // Remove on double click
    stickerEl.addEventListener('dblclick', () => {
      stickerEl.remove();
    });
    
    console.log(`✨ Sticker added: ${sticker}`);
  }
  
  addText() {
    const text = prompt('Nhập text bạn muốn thêm:');
    if (!text) return;
    
    const textEl = document.createElement('div');
    textEl.textContent = text;
    textEl.style.cssText = `
      position: absolute;
      font-size: 2rem;
      font-weight: bold;
      color: white;
      cursor: move;
      user-select: none;
      z-index: 10;
      top: 30%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
      padding: 0.5rem;
      background: rgba(0,0,0,0.3);
      border-radius: 8px;
    `;
    
    // Add to camera container
    document.querySelector('.camera-container').appendChild(textEl);
    
    // Make draggable
    this.makeDraggable(textEl);
    
    // Remove on double click
    textEl.addEventListener('dblclick', () => {
      textEl.remove();
    });
    
    console.log(`📝 Text added: ${text}`);
  }
  
  makeDraggable(element) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    
    element.onmousedown = dragMouseDown;
    
    function dragMouseDown(e) {
      e = e || window.event;
      e.preventDefault();
      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = closeDragElement;
      document.onmousemove = elementDrag;
    }
    
    function elementDrag(e) {
      e = e || window.event;
      e.preventDefault();
      pos1 = pos3 - e.clientX;
      pos2 = pos4 - e.clientY;
      pos3 = e.clientX;
      pos4 = e.clientY;
      element.style.top = (element.offsetTop - pos2) + "px";
      element.style.left = (element.offsetLeft - pos1) + "px";
    }
    
    function closeDragElement() {
      document.onmouseup = null;
      document.onmousemove = null;
    }
  }
  
  openGallery() {
    const modal = document.getElementById('galleryModal');
    const container = document.getElementById('galleryContainer');
    
    container.innerHTML = '';
    
    if (this.photos.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #666; padding: 2rem;">Chưa có ảnh nào. Hãy chụp ảnh đầu tiên!</p>';
    } else {
      this.photos.forEach(photo => {
        const item = document.createElement('div');
        item.className = 'gallery-item';
        item.innerHTML = `<img src="${photo.dataURL}" alt="Photo">`;
        
        item.addEventListener('click', () => {
          this.currentPreviewPhoto = photo;
          this.closeGallery();
          this.showPreview(photo);
        });
        
        container.appendChild(item);
      });
    }
    
    modal.classList.add('active');
  }
  
  closeGallery() {
    document.getElementById('galleryModal').classList.remove('active');
  }
  
  openSettings() {
    const modal = document.getElementById('settingsModal');
    
    // Update settings UI
    document.getElementById('soundToggle').checked = this.settings.sound;
    document.getElementById('countdownTime').value = this.settings.countdownTime;
    document.getElementById('photoQuality').value = this.settings.photoQuality;
    
    modal.classList.add('active');
  }
  
  closeSettings() {
    document.getElementById('settingsModal').classList.remove('active');
  }
  
  closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
      modal.classList.remove('active');
    });
  }
  
  loadSettings() {
    const saved = localStorage.getItem('photobooth-settings');
    if (saved) {
      this.settings = { ...this.settings, ...JSON.parse(saved) };
    }
  }
  
  saveSettings() {
    localStorage.setItem('photobooth-settings', JSON.stringify(this.settings));
  }
  
  showError(message) {
    alert(message); // Simple error display - could be enhanced with custom modal
  }
  
  renderGallery() {
    // Initial gallery count could be shown in header
    const count = this.photos.length;
    console.log(`📸 Gallery contains ${count} photos`);
  }
  
  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  // Cleanup method
  destroy() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
  }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.photoboothApp = new PhotoboothApp();
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
  if (document.hidden && window.photoboothApp) {
    // Pause any ongoing operations when page is hidden
    window.photoboothApp.isCapturing = false;
  }
});

// Handle beforeunload to cleanup camera
window.addEventListener('beforeunload', () => {
  if (window.photoboothApp) {
    window.photoboothApp.destroy();
  }
});