import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const SUPABASE_URL = 'https://gfvvwebseivquidhlrlc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdmdnZ3ZWJzZWl2cXVpZGhscmxjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4NjcyMzQsImV4cCI6MjA3ODQ0MzIzNH0.ZRAPVpADjYObBtsu9XxY-J_uJXH1pQKf6aR5J-FAInA';

class PhotoboothStudioPro {
  constructor() {
    // Core properties
    this.video = document.getElementById('video');
    this.canvas = document.getElementById('canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // Supabase client
    this.supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    
    // App state
    this.stream = null;
    this.currentMode = 'photo';
    this.currentCaptureMode = 'single';
    this.currentFrame = 'none';
    this.currentFilter = 'none';
    this.currentEffect = 'none';
    this.facingMode = 'user';
    
    // Capture states
    this.isCapturing = false;
    this.isRecording = false;
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.recordingStartTime = 0;
    
    // Data storage
    this.photos = [];
    this.videos = [];
    this.user = null;
    
    // Interactive elements
    this.draggableElements = [];
    this.selectedElement = null;
    
    // Settings
    this.settings = {
      theme: 'auto',
      language: 'vi',
      resolution: '1920x1080',
      quality: 0.9,
      sound: true,
      volume: 0.7,
      countdownTime: 3,
      autofocus: true,
      stabilization: false,
      autoUpload: false,
      faceTracking: false,
      arFilters: false,
      gpuAcceleration: true,
      webgl: true,
      debug: false,
      performanceMonitor: false
    };
    
    // Advanced features
    this.aiEnabled = false;
    this.particleSystem = null;
    this.motionTracker = null;
    this.faceDetector = null;
    this.gestureRecognizer = null;
    
    // Performance monitoring
    this.performanceStats = {
      fps: 0,
      frameTime: 0,
      memoryUsage: 0,
      lastFrameTime: 0
    };
    
    // Animation frame ID
    this.animationFrame = null;
    this.performanceInterval = null;
    
    // Initialize
    this.init();
  }
  
  async init() {
    try {
      this.showLoadingScreen();
      await this.initializeCore();
      await this.initializeCamera();
      await this.initializeSupabase();
      this.setupEventListeners();
      this.setupAdvancedFeatures();
      this.loadSettings();
      this.loadLocalData();
      this.startPerformanceMonitoring();
      this.hideLoadingScreen();
      this.showNotification('Khởi tạo thành công!', 'PhotoBooth Studio Pro đã sẵn sàng', 'success');
      console.log('📸 PhotoBooth Studio Pro initialized successfully!');
    } catch (error) {
      console.error('Failed to initialize:', error);
      this.hideLoadingScreen();
      this.showNotification('Lỗi khởi tạo', error.message, 'error');
    }
  }
  
  showLoadingScreen() {
    const loadingScreen = document.getElementById('loadingScreen');
    const app = document.getElementById('app');
    loadingScreen.classList.remove('hidden');
    app.classList.remove('loaded');
  }
  
  hideLoadingScreen() {
    const loadingScreen = document.getElementById('loadingScreen');
    const app = document.getElementById('app');
    
    setTimeout(() => {
      loadingScreen.classList.add('hidden');
      app.classList.add('loaded');
    }, 1000);
  }
  
  async initializeCore() {
    // Set theme
    this.applyTheme();
    
    // Initialize canvas
    this.setupCanvas();
    
    // Initialize sticker categories
    this.initializeStickerGrid();
    
    // Setup resize observer
    this.setupResizeObserver();
  }
  
  async initializeCamera() {
    try {
      await this.setupCamera();
      this.startVideoPreview();
    } catch (error) {
      console.error('Camera initialization failed:', error);
      throw new Error('Không thể khởi tạo camera. Vui lòng kiểm tra quyền truy cập.');
    }
  }
  
  async initializeSupabase() {
    try {
      console.log('🔗 Connecting to Supabase...', SUPABASE_URL);
      
      // Test connection and get session
      const { data, error } = await this.supabase.auth.getSession();
      if (error) {
        console.warn('Supabase connection warning:', error);
        this.updateConnectionStatus(false);
      } else {
        console.log('✅ Supabase connected successfully');
        this.updateConnectionStatus(true);
        
        if (data.session) {
          this.user = data.session.user;
          this.updateUserProfile();
          console.log('👤 User authenticated:', this.user.email);
          
          // Load user photos from Supabase
          await this.loadFromSupabase();
        } else {
          console.log('👤 No active session');
        }
      }
      
      // Listen for auth changes
      this.supabase.auth.onAuthStateChange((event, session) => {
        console.log('🔐 Auth state changed:', event, session);
        if (session) {
          this.user = session.user;
          this.updateUserProfile();
          this.loadFromSupabase();
        } else {
          this.user = null;
          this.updateUserProfile();
        }
      });
      
    } catch (error) {
      console.warn('Supabase initialization failed:', error);
      this.updateConnectionStatus(false);
    }
  }
  
  updateConnectionStatus(online) {
    const status = document.getElementById('supabaseStatus');
    const icon = status.querySelector('i');
    const text = status.querySelector('span');
    const cloudIcon = document.getElementById('cloudIcon');
    const cloudStatus = document.getElementById('cloudStatus');
    
    if (online) {
      icon.className = 'fas fa-circle online';
      text.textContent = 'Online';
      cloudIcon.className = 'fas fa-cloud-upload-alt';
      cloudStatus.textContent = 'Đã kết nối';
    } else {
      icon.className = 'fas fa-circle offline';
      text.textContent = 'Offline';
      cloudIcon.className = 'fas fa-cloud-slash';
      cloudStatus.textContent = 'Offline';
    }
  }
  
  updateUserProfile() {
    const avatar = document.getElementById('userAvatar');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (this.user) {
      avatar.src = this.user.user_metadata?.avatar_url || 
                   `https://ui-avatars.com/api/?name=${encodeURIComponent(this.user.email)}&background=6366f1&color=fff`;
      loginBtn.style.display = 'none';
      logoutBtn.style.display = 'block';
      logoutBtn.textContent = `Đăng xuất (${this.user.email})`;
    } else {
      avatar.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop&crop=faces&q=80';
      loginBtn.style.display = 'block';
      logoutBtn.style.display = 'none';
    }
  }
  
  async setupCamera() {
    const [width, height] = this.settings.resolution.split('x').map(Number);
    
    const constraints = {
      video: {
        width: { ideal: width },
        height: { ideal: height },
        facingMode: this.facingMode,
        frameRate: { ideal: 30 }
      },
      audio: false
    };
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    
    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.video.srcObject = this.stream;
    
    return new Promise((resolve, reject) => {
      this.video.onloadedmetadata = () => {
        this.setupCanvas();
        this.updateCameraInfo();
        resolve();
      };
      
      this.video.onerror = reject;
    });
  }
  
  setupCanvas() {
    const rect = this.video.getBoundingClientRect();
    this.canvas.width = this.video.videoWidth || 1920;
    this.canvas.height = this.video.videoHeight || 1080;
  }
  
  startVideoPreview() {
    const updatePreview = () => {
      if (this.video.readyState === 4) {
        this.applyFilterToVideo();
        this.updatePerformanceStats();
      }
      
      if (!this.isCapturing) {
        this.animationFrame = requestAnimationFrame(updatePreview);
      }
    };
    
    updatePreview();
  }
  
  applyFilterToVideo() {
    this.video.className = `filter-${this.currentFilter}`;
  }
  
  updateCameraInfo() {
    const resolution = `${this.canvas.width}x${this.canvas.height}`;
    const fps = Math.round(this.performanceStats.fps);
    
    document.getElementById('resolutionText').textContent = resolution;
    document.getElementById('fpsText').textContent = `${fps} FPS`;
  }
  
  setupAdvancedFeatures() {
    // Initialize particle system
    this.particleSystem = new ParticleSystem(document.getElementById('particleSystem'));
    
    // Initialize motion tracker
    if (this.settings.faceTracking) {
      this.initializeFaceTracking();
    }
    
    // Initialize gesture recognition
    this.initializeGestureRecognition();
    
    // Initialize AI features
    if (this.aiEnabled) {
      this.initializeAIFeatures();
    }
  }
  
  async initializeFaceTracking() {
    // Placeholder for face tracking implementation
    // In production, you would integrate with libraries like MediaPipe
    console.log('Face tracking initialized');
  }
  
  initializeGestureRecognition() {
    // Placeholder for gesture recognition
    console.log('Gesture recognition initialized');
  }
  
  initializeAIFeatures() {
    // Placeholder for AI features
    console.log('AI features initialized');
  }
  
  setupEventListeners() {
    // Mode tabs
    document.querySelectorAll('.mode-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.setMode(e.target.dataset.mode);
      });
    });
    
    // Panel tabs
    document.querySelectorAll('.panel-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.switchPanel(e.target.dataset.panel);
      });
    });
    
    // Capture controls
    document.getElementById('captureBtn').addEventListener('click', () => this.handleCapture());
    document.getElementById('switchCameraBtn').addEventListener('click', () => this.switchCamera());
    
    // Capture modes
    document.querySelectorAll('.mini-mode').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.setCaptureMode(e.target.dataset.capture);
      });
    });
    
    // Gallery preview
    document.getElementById('galleryPreviewBtn').addEventListener('click', () => this.openGallery());
    
    // Voice and gesture controls
    document.getElementById('voiceControlBtn').addEventListener('click', () => this.toggleVoiceControl());
    document.getElementById('gestureControlBtn').addEventListener('click', () => this.toggleGestureControl());
    document.getElementById('autoModeBtn').addEventListener('click', () => this.toggleAutoMode());
    
    // Workspace actions
    document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());
    document.getElementById('mirrorModeBtn').addEventListener('click', () => this.toggleMirrorMode());
    
    // Navigation actions
    document.getElementById('aiModeBtn').addEventListener('click', () => this.toggleAIMode());
    document.getElementById('liveShareBtn').addEventListener('click', () => this.toggleLiveShare());
    document.getElementById('galleryBtn').addEventListener('click', () => this.openGallery());
    document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
    
    // Auth buttons
    document.getElementById('loginBtn').addEventListener('click', () => this.handleLogin());
    document.getElementById('logoutBtn').addEventListener('click', () => this.handleLogout());
    
    // Mode cards
    document.querySelectorAll('.mode-card').forEach(card => {
      card.addEventListener('click', (e) => {
        this.setCaptureMode(e.currentTarget.dataset.mode);
      });
    });
    
    // Filter cards
    document.querySelectorAll('.filter-card').forEach(card => {
      card.addEventListener('click', (e) => {
        this.setFilter(e.currentTarget.dataset.filter);
      });
    });
    
    // Frame cards
    document.querySelectorAll('.frame-card').forEach(card => {
      card.addEventListener('click', (e) => {
        this.setFrame(e.currentTarget.dataset.frame);
      });
    });
    
    // Effect buttons
    document.querySelectorAll('.effect-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.setEffect(e.currentTarget.dataset.effect);
      });
    });
    
    // Timer buttons
    document.querySelectorAll('.timer-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.setTimer(parseInt(e.target.dataset.timer));
      });
    });
    
    // Adjustment sliders
    this.setupAdjustmentSliders();
    
    // Sticker and text controls
    document.getElementById('addTextBtn').addEventListener('click', () => this.openTextEditor());
    document.getElementById('addStickerBtn').addEventListener('click', () => this.toggleStickerPanel());
    document.getElementById('clearElementsBtn').addEventListener('click', () => this.clearAllElements());
    
    // Category tabs
    document.querySelectorAll('.category-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.switchStickerCategory(e.target.dataset.category);
      });
    });
    
    // AI feature buttons
    document.querySelectorAll('.ai-feature-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.applyAIFeature(e.currentTarget.dataset.ai);
      });
    });
    
    // Settings controls
    this.setupSettingsListeners();
    
    // Modal controls
    this.setupModalListeners();
    
    // Keyboard shortcuts
    this.setupKeyboardShortcuts();
    
    // Touch and gesture events
    this.setupTouchEvents();
  }
  
  // Authentication Methods
  async handleLogin() {
    try {
      const { data, error } = await this.supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      
      if (error) throw error;
      
      this.showNotification('Đang đăng nhập...', 'Redirecting to Google', 'info');
      
    } catch (error) {
      console.error('Login failed:', error);
      this.showNotification('Lỗi đăng nhập', error.message, 'error');
    }
  }
  
  async handleLogout() {
    try {
      const { error } = await this.supabase.auth.signOut();
      if (error) throw error;
      
      this.showNotification('Đã đăng xuất', 'Logged out successfully', 'success');
      
    } catch (error) {
      console.error('Logout failed:', error);
      this.showNotification('Lỗi đăng xuất', error.message, 'error');
    }
  }
  
  setupAdjustmentSliders() {
    const sliders = [
      'brightnessSlider',
      'contrastSlider',
      'saturationSlider',
      'sharpnessSlider'
    ];
    
    sliders.forEach(sliderId => {
      const slider = document.getElementById(sliderId);
      const valueSpan = slider.parentElement.querySelector('.adjustment-value');
      
      slider.addEventListener('input', (e) => {
        const value = e.target.value;
        valueSpan.textContent = value;
        this.applyAdjustment(sliderId.replace('Slider', ''), value);
      });
    });
  }
  
  setupSettingsListeners() {
    // Settings tabs
    document.querySelectorAll('.settings-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.switchSettingsTab(e.target.dataset.tab);
      });
    });
    
    // Theme selector
    document.getElementById('themeSelect').addEventListener('change', (e) => {
      this.settings.theme = e.target.value;
      this.applyTheme();
      this.saveSettings();
    });
    
    // Language selector
    document.getElementById('languageSelect').addEventListener('change', (e) => {
      this.settings.language = e.target.value;
      this.saveSettings();
    });
    
    // Resolution selector
    document.getElementById('resolutionSelect').addEventListener('change', async (e) => {
      this.settings.resolution = e.target.value;
      await this.setupCamera();
      this.saveSettings();
    });
    
    // Quality slider
    document.getElementById('qualitySlider').addEventListener('input', (e) => {
      this.settings.quality = parseFloat(e.target.value);
      document.querySelector('.quality-value').textContent = `${Math.round(e.target.value * 100)}%`;
      this.saveSettings();
    });
    
    // Toggle switches
    const toggles = [
      'autofocusToggle',
      'shutterSoundToggle',
      'countdownSoundToggle',
      'autoUploadToggle',
      'faceTrackingToggle',
      'arFiltersToggle',
      'gpuAccelToggle',
      'webglToggle',
      'debugToggle',
      'perfMonitorToggle',
      'stabilizationToggle',
      'autofocusSetting'
    ];
    
    toggles.forEach(toggleId => {
      const toggle = document.getElementById(toggleId);
      if (toggle) {
        toggle.addEventListener('change', (e) => {
          const setting = toggleId.replace('Toggle', '').replace('Setting', '');
          this.settings[setting] = e.target.checked;
          this.applySettingChange(setting, e.target.checked);
          this.saveSettings();
        });
      }
    });
    
    // Volume slider
    document.getElementById('volumeSlider').addEventListener('input', (e) => {
      this.settings.volume = parseFloat(e.target.value) / 100;
      this.saveSettings();
    });
    
    // Reset and export buttons
    document.getElementById('resetSettingsBtn').addEventListener('click', () => this.resetSettings());
    document.getElementById('exportSettingsBtn').addEventListener('click', () => this.exportSettings());
    document.getElementById('importSettingsBtn').addEventListener('click', () => this.importSettings());
    document.getElementById('clearStorageBtn').addEventListener('click', () => this.clearStorage());
  }
  
  setupModalListeners() {
    // Gallery modal
    document.getElementById('closeGalleryBtn').addEventListener('click', () => this.closeGallery());
    document.getElementById('selectModeBtn').addEventListener('click', () => this.toggleGallerySelectMode());
    document.getElementById('uploadBtn').addEventListener('click', () => this.uploadPhotos());
    
    // Preview modal
    document.getElementById('closePreviewBtn').addEventListener('click', () => this.closePreview());
    document.getElementById('editPhotoBtn').addEventListener('click', () => this.editPhoto());
    document.getElementById('sharePhotoBtn').addEventListener('click', () => this.sharePhoto());
    document.getElementById('downloadPhotoBtn').addEventListener('click', () => this.downloadPhoto());
    document.getElementById('favoriteBtn').addEventListener('click', () => this.toggleFavorite());
    document.getElementById('deletePhotoBtn').addEventListener('click', () => this.deletePhoto());
    
    // Settings modal
    document.getElementById('closeSettingsBtn').addEventListener('click', () => this.closeSettings());
    
    // Text editor modal
    document.getElementById('closeTextEditorBtn').addEventListener('click', () => this.closeTextEditor());
    document.getElementById('cancelTextBtn').addEventListener('click', () => this.closeTextEditor());
    document.getElementById('applyTextBtn').addEventListener('click', () => this.applyText());
    
    // Close modals on backdrop click
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
        }
      });
    });
  }
  
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Don't trigger shortcuts if user is typing
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.handleCapture();
          break;
        case 'Escape':
          this.closeAllModals();
          break;
        case 'KeyF':
          if (e.ctrlKey) {
            e.preventDefault();
            this.toggleFullscreen();
          }
          break;
        case 'KeyS':
          if (e.ctrlKey) {
            e.preventDefault();
            this.openSettings();
          }
          break;
        case 'KeyG':
          if (e.ctrlKey) {
            e.preventDefault();
            this.openGallery();
          }
          break;
        case 'KeyZ':
          if (e.ctrlKey) {
            e.preventDefault();
            this.undo();
          }
          break;
        case 'KeyY':
          if (e.ctrlKey) {
            e.preventDefault();
            this.redo();
          }
          break;
      }
    });
  }
  
  setupTouchEvents() {
    // Add touch support for mobile devices
    let touchStartX = 0;
    let touchStartY = 0;
    
    this.video.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    });
    
    this.video.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      
      const deltaX = touchEndX - touchStartX;
      const deltaY = touchEndY - touchStartY;
      
      // Swipe gestures
      if (Math.abs(deltaX) > 50) {
        if (deltaX > 0) {
          this.nextFilter();
        } else {
          this.previousFilter();
        }
      }
      
      if (Math.abs(deltaY) > 50) {
        if (deltaY > 0) {
          this.nextFrame();
        } else {
          this.previousFrame();
        }
      }
    });
  }
  
  setupResizeObserver() {
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === this.video) {
          this.setupCanvas();
        }
      }
    });
    
    resizeObserver.observe(this.video);
  }
  
  // Mode Management
  setMode(mode) {
    this.currentMode = mode;
    
    // Update UI
    document.querySelectorAll('.mode-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.mode === mode);
    });
    
    // Show/hide relevant controls
    this.updateModeUI();
    
    console.log(`📷 Mode set to: ${mode}`);
  }
  
  updateModeUI() {
    const captureIndicator = document.getElementById('captureIndicator');
    
    if (this.currentMode === 'video') {
      captureIndicator.style.display = this.isRecording ? 'flex' : 'none';
    } else {
      captureIndicator.style.display = 'none';
    }
  }
  
  setCaptureMode(mode) {
    this.currentCaptureMode = mode;
    
    // Update UI
    document.querySelectorAll('.mode-card').forEach(card => {
      card.classList.toggle('active', card.dataset.mode === mode);
    });
    
    document.querySelectorAll('.mini-mode').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.capture === mode);
    });
    
    console.log(`📸 Capture mode set to: ${mode}`);
  }
  
  // Panel Management
  switchPanel(panel) {
    // Update tabs
    document.querySelectorAll('.panel-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.panel === panel);
    });
    
    // Update content
    document.querySelectorAll('.panel-content').forEach(content => {
      content.classList.toggle('active', content.id === `${panel}Panel`);
    });
  }
  
  // Filter Management
  setFilter(filter) {
    this.currentFilter = filter;
    
    // Update UI
    document.querySelectorAll('.filter-card').forEach(card => {
      card.classList.toggle('active', card.dataset.filter === filter);
    });
    
    // Apply to video preview
    this.applyFilterToVideo();
    
    console.log(`🎨 Filter set to: ${filter}`);
  }
  
  nextFilter() {
    const filters = ['none', 'vintage', 'bw', 'sepia', 'warm', 'cool', 'dramatic', 'neon'];
    const currentIndex = filters.indexOf(this.currentFilter);
    const nextIndex = (currentIndex + 1) % filters.length;
    this.setFilter(filters[nextIndex]);
  }
  
  previousFilter() {
    const filters = ['none', 'vintage', 'bw', 'sepia', 'warm', 'cool', 'dramatic', 'neon'];
    const currentIndex = filters.indexOf(this.currentFilter);
    const prevIndex = currentIndex === 0 ? filters.length - 1 : currentIndex - 1;
    this.setFilter(filters[prevIndex]);
  }
  
  // Frame Management
  setFrame(frame) {
    this.currentFrame = frame;
    
    // Update UI
    document.querySelectorAll('.frame-card').forEach(card => {
      card.classList.toggle('active', card.dataset.frame === frame);
    });
    
    console.log(`🖼️ Frame set to: ${frame}`);
  }
  
  nextFrame() {
    const frames = ['none', 'polaroid', 'vintage', 'modern', 'birthday', 'wedding', 'christmas', 'halloween'];
    const currentIndex = frames.indexOf(this.currentFrame);
    const nextIndex = (currentIndex + 1) % frames.length;
    this.setFrame(frames[nextIndex]);
  }
  
  previousFrame() {
    const frames = ['none', 'polaroid', 'vintage', 'modern', 'birthday', 'wedding', 'christmas', 'halloween'];
    const currentIndex = frames.indexOf(this.currentFrame);
    const prevIndex = currentIndex === 0 ? frames.length - 1 : currentIndex - 1;
    this.setFrame(frames[prevIndex]);
  }
  
  // Effect Management
  setEffect(effect) {
    this.currentEffect = effect;
    
    // Update UI
    document.querySelectorAll('.effect-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.effect === effect);
    });
    
    // Apply effect
    this.applyEffect(effect);
    
    console.log(`✨ Effect set to: ${effect}`);
  }
  
  applyEffect(effect) {
    switch (effect) {
      case 'particles':
        this.particleSystem.start('sparkles');
        break;
      case 'snow':
        this.particleSystem.start('snow');
        break;
      case 'hearts':
        this.particleSystem.start('hearts');
        break;
      case 'confetti':
        this.particleSystem.start('confetti');
        break;
      case 'none':
      default:
        this.particleSystem.stop();
        break;
    }
  }
  
  // Timer Management
  setTimer(seconds) {
    this.settings.countdownTime = seconds;
    
    // Update UI
    document.querySelectorAll('.timer-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.timer) === seconds);
    });
    
    this.saveSettings();
  }
  
  // Adjustment Controls
  applyAdjustment(type, value) {
    const adjustments = {
      brightness: `brightness(${100 + parseInt(value)}%)`,
      contrast: `contrast(${100 + parseInt(value)}%)`,
      saturation: `saturate(${100 + parseInt(value)}%)`,
      sharpness: value > 100 ? `contrast(${value/50})` : 'none'
    };
    
    // This would be applied during photo capture
    console.log(`🔧 ${type} adjusted to: ${value}`);
  }
  
  // Capture Functionality
  async handleCapture() {
    if (this.isCapturing || this.isRecording) return;
    
    try {
      switch (this.currentMode) {
        case 'photo':
          await this.capturePhoto();
          break;
        case 'video':
          await this.captureVideo();
          break;
        case 'gif':
          await this.captureGif();
          break;
        case 'collage':
          await this.captureCollage();
          break;
        case 'ai':
          await this.captureWithAI();
          break;
      }
    } catch (error) {
      console.error('Capture failed:', error);
      this.showNotification('Lỗi chụp ảnh', error.message, 'error');
    }
  }
  
  async capturePhoto() {
    this.isCapturing = true;
    
    try {
      switch (this.currentCaptureMode) {
        case 'single':
          await this.captureSingle();
          break;
        case 'burst':
          await this.captureBurst();
          break;
        case 'timer':
          await this.captureWithTimer();
          break;
      }
    } finally {
      this.isCapturing = false;
    }
  }
  
  async captureSingle() {
    if (this.settings.countdownTime > 0) {
      await this.showCountdown();
    }
    
    const photo = await this.takePhoto();
    await this.savePhoto(photo);
    this.showPreview(photo);
    this.updateGalleryPreview(photo);
  }
  
  async captureBurst() {
    if (this.settings.countdownTime > 0) {
      await this.showCountdown();
    }
    
    const photos = [];
    const burstCount = 5;
    
    for (let i = 0; i < burstCount; i++) {
      const photo = await this.takePhoto();
      photos.push(photo);
      await this.wait(200); // 200ms between shots
    }
    
    await this.saveBurstPhotos(photos);
    this.showBurstPreview(photos);
    this.updateGalleryPreview(photos[0]);
  }
  
  async captureWithTimer() {
    const timerDuration = parseInt(document.getElementById('intervalInput').value) * 1000;
    await this.showCountdown();
    
    const photo = await this.takePhoto();
    await this.savePhoto(photo);
    this.showPreview(photo);
    
    // Schedule next capture if auto mode is enabled
    if (document.getElementById('autoShootToggle').checked) {
      setTimeout(() => this.captureWithTimer(), timerDuration);
    }
  }
  
  async captureVideo() {
    if (!this.isRecording) {
      await this.startVideoRecording();
    } else {
      await this.stopVideoRecording();
    }
  }
  
  async startVideoRecording() {
    try {
      const stream = this.video.captureStream ? this.video.captureStream() : this.stream;
      
      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });
      
      this.recordedChunks = [];
      this.recordingStartTime = Date.now();
      
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          this.recordedChunks.push(e.data);
        }
      };
      
      this.mediaRecorder.onstop = () => {
        this.processVideoRecording();
      };
      
      this.mediaRecorder.start(1000); // Collect data every second
      this.isRecording = true;
      
      // Update UI
      document.getElementById('captureIndicator').classList.add('active');
      this.updateCaptureButton();
      
      this.showNotification('Đang quay video', 'Video recording started', 'info');
      
    } catch (error) {
      console.error('Failed to start video recording:', error);
      throw error;
    }
  }
  
  async stopVideoRecording() {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.isRecording = false;
      
      // Update UI
      document.getElementById('captureIndicator').classList.remove('active');
      this.updateCaptureButton();
    }
  }
  
  processVideoRecording() {
    const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
    const video = {
      id: Date.now() + Math.random(),
      blob: blob,
      url: URL.createObjectURL(blob),
      timestamp: new Date().toISOString(),
      duration: this.calculateVideoDuration(),
      size: blob.size
    };
    
    this.saveVideo(video);
    this.showVideoPreview(video);
    this.showNotification('Video đã lưu', 'Video recording saved successfully', 'success');
  }
  
  calculateVideoDuration() {
    // Estimate duration based on recording time
    return Date.now() - this.recordingStartTime;
  }
  
  async captureGif() {
    const frames = [];
    const frameCount = 10;
    const frameDelay = 150;
    
    await this.showCountdown('GIF');
    
    for (let i = 0; i < frameCount; i++) {
      const photo = await this.takePhoto();
      frames.push(photo);
      await this.wait(frameDelay);
    }
    
    // In a real implementation, you would use a GIF encoder library
    const gif = await this.createGif(frames);
    await this.saveGif(gif);
    this.showPreview(gif);
  }
  
  async captureCollage() {
    const photos = [];
    const photoCount = 4;
    
    for (let i = 0; i < photoCount; i++) {
      await this.showCountdown(`${i + 1}/${photoCount}`);
      const photo = await this.takePhoto();
      photos.push(photo);
      
      if (i < photoCount - 1) {
        await this.wait(2000);
      }
    }
    
    const collage = await this.createCollage(photos);
    await this.savePhoto(collage);
    this.showPreview(collage);
  }
  
  async captureWithAI() {
    // AI-enhanced capture with automatic optimization
    await this.showCountdown();
    
    const photo = await this.takePhoto();
    
    // Apply AI enhancements
    if (this.aiEnabled) {
      await this.enhanceWithAI(photo);
    }
    
    await this.savePhoto(photo);
    this.showPreview(photo);
  }
  
  async takePhoto() {
    // Setup canvas
    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;
    
    // Apply current filter and adjustments
    this.applyCanvasFilters();
    
    // Draw video frame
    this.ctx.drawImage(this.video, 0, 0);
    
    // Apply frame if selected
    if (this.currentFrame !== 'none') {
      await this.applyFrame();
    }
    
    // Apply draggable elements
    this.applyDraggableElements();
    
    // Show flash effect
    this.showFlash();
    
    // Play shutter sound
    this.playShutterSound();
    
    // Convert to blob
    return new Promise(resolve => {
      this.canvas.toBlob(blob => {
        const photo = {
          id: Date.now() + Math.random(),
          blob: blob,
          dataURL: URL.createObjectURL(blob),
          timestamp: new Date().toISOString(),
          mode: this.currentMode,
          captureMode: this.currentCaptureMode,
          frame: this.currentFrame,
          filter: this.currentFilter,
          effect: this.currentEffect,
          size: blob.size,
          dimensions: {
            width: this.canvas.width,
            height: this.canvas.height
          }
        };
        resolve(photo);
      }, 'image/jpeg', this.settings.quality);
    });
  }
  
  applyCanvasFilters() {
    const filters = [];
    
    // Apply current filter
    const filterMap = {
      'none': '',
      'vintage': 'sepia(50%) contrast(1.2) brightness(1.1)',
      'bw': 'grayscale(100%)',
      'sepia': 'sepia(100%)',
      'warm': 'hue-rotate(15deg) saturate(1.3) brightness(1.1)',
      'cool': 'hue-rotate(-15deg) saturate(1.2) brightness(1.05)',
      'dramatic': 'contrast(1.5) brightness(0.8) saturate(1.2)',
      'neon': 'saturate(2) brightness(1.2) contrast(1.3)'
    };
    
    if (filterMap[this.currentFilter]) {
      filters.push(filterMap[this.currentFilter]);
    }
    
    // Apply manual adjustments
    const brightness = document.getElementById('brightnessSlider').value;
    const contrast = document.getElementById('contrastSlider').value;
    const saturation = document.getElementById('saturationSlider').value;
    
    if (brightness !== '0') {
      filters.push(`brightness(${100 + parseInt(brightness)}%)`);
    }
    
    if (contrast !== '0') {
      filters.push(`contrast(${100 + parseInt(contrast)}%)`);
    }
    
    if (saturation !== '0') {
      filters.push(`saturate(${100 + parseInt(saturation)}%)`);
    }
    
    this.ctx.filter = filters.join(' ') || 'none';
  }
  
  async applyFrame() {
    switch (this.currentFrame) {
      case 'polaroid':
        this.drawPolaroidFrame();
        break;
      case 'vintage':
        this.drawVintageFrame();
        break;
      case 'modern':
        this.drawModernFrame();
        break;
      case 'birthday':
        this.drawEventFrame('🎂', '#FFD700');
        break;
      case 'wedding':
        this.drawEventFrame('💒', '#FFB6C1');
        break;
      case 'christmas':
        this.drawEventFrame('🎄', '#228B22');
        break;
      case 'halloween':
        this.drawEventFrame('🎃', '#FF8C00');
        break;
    }
  }
  
  drawPolaroidFrame() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const borderSize = Math.min(width, height) * 0.05;
    const bottomBorder = borderSize * 3;
    
    // White border
    ctx.fillStyle = 'white';
    ctx.fillRect(0, height - bottomBorder, width, bottomBorder);
    ctx.fillRect(0, 0, borderSize, height);
    ctx.fillRect(width - borderSize, 0, borderSize, height);
    ctx.fillRect(0, 0, width, borderSize);
    
    // Shadow effect
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(borderSize, height - 20, width - (borderSize * 2), 20);
  }
  
  drawVintageFrame() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const borderSize = Math.min(width, height) * 0.04;
    
    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#8B4513');
    gradient.addColorStop(1, '#DAA520');
    
    ctx.fillStyle = gradient;
    
    // Draw borders
    ctx.fillRect(0, 0, width, borderSize);
    ctx.fillRect(0, height - borderSize, width, borderSize);
    ctx.fillRect(0, 0, borderSize, height);
    ctx.fillRect(width - borderSize, 0, borderSize, height);
    
    // Corner decorations
    ctx.fillStyle = '#DAA520';
    const cornerSize = borderSize * 2;
    ctx.fillRect(0, 0, cornerSize, cornerSize);
    ctx.fillRect(width - cornerSize, 0, cornerSize, cornerSize);
    ctx.fillRect(0, height - cornerSize, cornerSize, cornerSize);
    ctx.fillRect(width - cornerSize, height - cornerSize, cornerSize, cornerSize);
  }
  
  drawModernFrame() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const borderSize = Math.min(width, height) * 0.02;
    
    // Modern gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#667eea');
    gradient.addColorStop(1, '#764ba2');
    
    ctx.fillStyle = gradient;
    
    // Thin modern border
    ctx.fillRect(0, 0, width, borderSize);
    ctx.fillRect(0, height - borderSize, width, borderSize);
    ctx.fillRect(0, 0, borderSize, height);
    ctx.fillRect(width - borderSize, 0, borderSize, height);
  }
  
  drawEventFrame(emoji, color) {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const borderSize = Math.min(width, height) * 0.06;
    
    // Colored border
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, borderSize);
    ctx.fillRect(0, height - borderSize, width, borderSize);
    ctx.fillRect(0, 0, borderSize, height);
    ctx.fillRect(width - borderSize, 0, borderSize, height);
    
    // Event emoji in corners
    ctx.font = `${borderSize * 0.8}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText(emoji, borderSize / 2, borderSize * 0.7);
    ctx.fillText(emoji, width - borderSize / 2, borderSize * 0.7);
    ctx.fillText(emoji, borderSize / 2, height - borderSize * 0.3);
    ctx.fillText(emoji, width - borderSize / 2, height - borderSize * 0.3);
  }
  
  applyDraggableElements() {
    this.draggableElements.forEach(element => {
      this.drawElementOnCanvas(element);
    });
  }
  
  drawElementOnCanvas(element) {
    const ctx = this.ctx;
    const rect = this.video.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    
    const x = (element.x - rect.left) * scaleX;
    const y = (element.y - rect.top) * scaleY;
    
    if (element.type === 'text') {
      ctx.font = `${element.fontSize * scaleY}px ${element.fontFamily}`;
      ctx.fillStyle = element.color;
      ctx.textAlign = element.align || 'left';
      
      // Apply text effects
      if (element.effects.includes('shadow')) {
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4 * scaleY;
        ctx.shadowOffsetX = 2 * scaleX;
        ctx.shadowOffsetY = 2 * scaleY;
      }
      
      if (element.effects.includes('outline')) {
        ctx.strokeStyle = element.outlineColor || '#000';
        ctx.lineWidth = 2 * Math.min(scaleX, scaleY);
        ctx.strokeText(element.text, x, y);
      }
      
      ctx.fillText(element.text, x, y);
      
      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
    } else if (element.type === 'sticker') {
      // For emojis/stickers, we draw them as text
      ctx.font = `${element.size * scaleY}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText(element.content, x, y);
    }
  }
  
  showFlash() {
    const flash = document.getElementById('flashEffect');
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 300);
  }
  
  playShutterSound() {
    if (this.settings.sound) {
      const audio = document.getElementById('shutterSound');
      audio.volume = this.settings.volume;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }
  
  async showCountdown(message = null) {
    const overlay = document.getElementById('countdownOverlay');
    const number = overlay.querySelector('.countdown-number');
    const messageEl = overlay.querySelector('.countdown-message');
    const progressCircle = overlay.querySelector('.countdown-progress');
    
    overlay.classList.add('active');
    
    if (message) {
      number.textContent = message;
      messageEl.textContent = 'Chuẩn bị chụp ảnh!';
      
      if (this.settings.sound) {
        const audio = document.getElementById('countdownSound');
        audio.volume = this.settings.volume;
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
      
      await this.wait(1500);
    } else {
      const totalTime = this.settings.countdownTime;
      
      for (let i = totalTime; i > 0; i--) {
        number.textContent = i;
        messageEl.textContent = i === 1 ? 'Chụp!' : 'Chuẩn bị...';
        
        // Animate progress circle
        const progress = (totalTime - i + 1) / totalTime * 314;
        progressCircle.style.strokeDashoffset = 314 - progress;
        
        if (this.settings.sound) {
          const audio = document.getElementById('countdownSound');
          audio.volume = this.settings.volume;
          audio.currentTime = 0;
          audio.play().catch(() => {});
        }
        
        await this.wait(1000);
      }
    }
    
    overlay.classList.remove('active');
  }
  
  updateCaptureButton() {
    const btn = document.getElementById('captureBtn');
    const icon = btn.querySelector('i');
    
    if (this.currentMode === 'video') {
      if (this.isRecording) {
        icon.className = 'fas fa-stop';
        btn.style.background = 'var(--danger-color)';
      } else {
        icon.className = 'fas fa-play';
        btn.style.background = '';
      }
    } else {
      icon.className = 'fas fa-camera';
      btn.style.background = '';
    }
  }
  
  // Storage Management
  async savePhoto(photo) {
    this.photos.unshift(photo);
    this.saveLocalPhotos();
    this.updatePhotoCount();
    
    if (this.settings.autoUpload && this.user) {
      try {
        await this.uploadToSupabase(photo);
        this.showNotification('Đã tự động tải lên', 'Photo uploaded to cloud', 'success');
      } catch (error) {
        console.error('Failed to upload to Supabase:', error);
        this.showNotification('Lỗi tải lên cloud', error.message, 'error');
      }
    }
    
    console.log('📸 Photo saved:', photo.id);
  }
  
  async saveBurstPhotos(photos) {
    photos.forEach(photo => {
      photo.burst = true;
      photo.burstGroup = photos[0].id;
    });
    
    this.photos.unshift(...photos);
    this.saveLocalPhotos();
    this.updatePhotoCount();
    
    if (this.settings.autoUpload && this.user) {
      for (const photo of photos) {
        try {
          await this.uploadToSupabase(photo);
        } catch (error) {
          console.error('Failed to upload burst photo:', error);
        }
      }
    }
  }
  
  saveVideo(video) {
    this.videos.unshift(video);
    this.saveLocalVideos();
    console.log('🎥 Video saved:', video.id);
  }
  
  async saveGif(gif) {
    gif.type = 'gif';
    this.photos.unshift(gif);
    this.saveLocalPhotos();
    this.updatePhotoCount();
  }
  
  saveLocalPhotos() {
    try {
      // Only save essential data to localStorage (not blobs)
      const photoData = this.photos.map(photo => ({
        id: photo.id,
        timestamp: photo.timestamp,
        mode: photo.mode,
        captureMode: photo.captureMode,
        frame: photo.frame,
        filter: photo.filter,
        effect: photo.effect,
        size: photo.size,
        dimensions: photo.dimensions,
        favorite: photo.favorite || false,
        burst: photo.burst || false,
        burstGroup: photo.burstGroup
      }));
      
      localStorage.setItem('photobooth-photos', JSON.stringify(photoData));
    } catch (error) {
      console.error('Failed to save photos to localStorage:', error);
    }
  }
  
  saveLocalVideos() {
    try {
      const videoData = this.videos.map(video => ({
        id: video.id,
        timestamp: video.timestamp,
        duration: video.duration,
        size: video.size
      }));
      
      localStorage.setItem('photobooth-videos', JSON.stringify(videoData));
    } catch (error) {
      console.error('Failed to save videos to localStorage:', error);
    }
  }
  
  loadLocalData() {
    try {
      const photoData = JSON.parse(localStorage.getItem('photobooth-photos') || '[]');
      const videoData = JSON.parse(localStorage.getItem('photobooth-videos') || '[]');
      
      // Note: Actual image/video data would need to be reconstructed or re-fetched
      this.photos = photoData;
      this.videos = videoData;
      
      this.updatePhotoCount();
    } catch (error) {
      console.error('Failed to load local data:', error);
    }
  }
  
  updatePhotoCount() {
    const count = this.photos.length;
    document.getElementById('photoCount').textContent = count;
  }
  
  // Supabase Integration
  async uploadToSupabase(photo) {
    if (!this.user) {
      throw new Error('User not authenticated');
    }
    
    try {
      console.log('📤 Uploading photo to Supabase:', photo.id);
      
      // Upload image file
      const fileName = `${this.user.id}/${photo.id}.jpg`;
      const { data: uploadData, error: uploadError } = await this.supabase.storage
        .from('photos')
        .upload(fileName, photo.blob, {
          contentType: 'image/jpeg',
          upsert: false
        });
        
      if (uploadError) throw uploadError;
      
      console.log('✅ File uploaded successfully:', uploadData.path);
      
      // Save metadata to database
      const { data: dbData, error: dbError } = await this.supabase
        .from('photos')
        .insert([{
          id: photo.id,
          user_id: this.user.id,
          file_path: uploadData.path,
          timestamp: photo.timestamp,
          mode: photo.mode,
          capture_mode: photo.captureMode,
          frame: photo.frame,
          filter: photo.filter,
          effect: photo.effect,
          size: photo.size,
          width: photo.dimensions.width,
          height: photo.dimensions.height,
          favorite: false,
          burst: photo.burst || false,
          burst_group: photo.burstGroup || null
        }]);
        
      if (dbError) throw dbError;
      
      console.log('✅ Photo metadata saved to database');
      return dbData;
      
    } catch (error) {
      console.error('❌ Supabase upload failed:', error);
      throw error;
    }
  }
  
  async loadFromSupabase() {
    if (!this.user) return;
    
    try {
      console.log('📥 Loading photos from Supabase for user:', this.user.id);
      
      const { data, error } = await this.supabase
        .from('photos')
        .select('*')
        .eq('user_id', this.user.id)
        .order('timestamp', { ascending: false });
        
      if (error) throw error;
      
      console.log('✅ Loaded photos from Supabase:', data.length);
      
      // Merge with local photos
      this.photos = this.mergePhotoData(this.photos, data);
      this.updatePhotoCount();
      
    } catch (error) {
      console.error('❌ Failed to load from Supabase:', error);
    }
  }
  
  mergePhotoData(localPhotos, cloudPhotos) {
    // Merge logic to combine local and cloud data
    const merged = [...localPhotos];
    
    cloudPhotos.forEach(cloudPhoto => {
      const existingIndex = merged.findIndex(p => p.id === cloudPhoto.id);
      if (existingIndex === -1) {
        // Add cloud photo with proper structure
        merged.push({
          id: cloudPhoto.id,
          timestamp: cloudPhoto.timestamp,
          mode: cloudPhoto.mode,
          captureMode: cloudPhoto.capture_mode,
          frame: cloudPhoto.frame,
          filter: cloudPhoto.filter,
          effect: cloudPhoto.effect,
          size: cloudPhoto.size,
          dimensions: {
            width: cloudPhoto.width,
            height: cloudPhoto.height
          },
          favorite: cloudPhoto.favorite,
          burst: cloudPhoto.burst,
          burstGroup: cloudPhoto.burst_group,
          fromCloud: true,
          filePath: cloudPhoto.file_path
        });
      } else {
        // Update local with cloud data
        merged[existingIndex] = { 
          ...merged[existingIndex], 
          fromCloud: true,
          filePath: cloudPhoto.file_path,
          favorite: cloudPhoto.favorite
        };
      }
    });
    
    return merged.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }
  
  async getPhotoFromSupabase(photo) {
    if (!photo.fromCloud || !photo.filePath) {
      return photo.dataURL;
    }
    
    try {
      const { data, error } = await this.supabase.storage
        .from('photos')
        .createSignedUrl(photo.filePath, 3600); // 1 hour expiry
        
      if (error) throw error;
      
      return data.signedUrl;
    } catch (error) {
      console.error('Failed to get photo from Supabase:', error);
      return null;
    }
  }
  
  // Camera Controls
  async switchCamera() {
    try {
      this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
      await this.setupCamera();
      this.showNotification('Đã chuyển camera', `Camera ${this.facingMode === 'user' ? 'trước' : 'sau'}`, 'info');
    } catch (error) {
      console.error('Failed to switch camera:', error);
      this.showNotification('Lỗi chuyển camera', error.message, 'error');
    }
  }
  
  // Advanced Controls
  toggleVoiceControl() {
    const btn = document.getElementById('voiceControlBtn');
    const active = btn.classList.toggle('active');
    
    if (active) {
      this.startVoiceControl();
    } else {
      this.stopVoiceControl();
    }
  }
  
  startVoiceControl() {
    // Implement voice control using Web Speech API
    console.log('Voice control activated');
  }
  
  stopVoiceControl() {
    console.log('Voice control deactivated');
  }
  
  toggleGestureControl() {
    const btn = document.getElementById('gestureControlBtn');
    const active = btn.classList.toggle('active');
    
    if (active) {
      this.startGestureControl();
    } else {
      this.stopGestureControl();
    }
  }
  
  startGestureControl() {
    console.log('Gesture control activated');
  }
  
  stopGestureControl() {
    console.log('Gesture control deactivated');
  }
  
  toggleAutoMode() {
    const btn = document.getElementById('autoModeBtn');
    const active = btn.classList.toggle('active');
    
    if (active) {
      this.startAutoMode();
    } else {
      this.stopAutoMode();
    }
  }
  
  startAutoMode() {
    console.log('Auto mode activated');
    // Implement automatic photo taking based on smile detection, etc.
  }
  
  stopAutoMode() {
    console.log('Auto mode deactivated');
  }
  
  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }
  
  toggleMirrorMode() {
    const btn = document.getElementById('mirrorModeBtn');
    const active = btn.classList.toggle('active');
    
    if (active) {
      this.video.style.transform = 'scaleX(-1)';
    } else {
      this.video.style.transform = 'none';
    }
  }
  
  toggleAIMode() {
    const btn = document.getElementById('aiModeBtn');
    this.aiEnabled = !this.aiEnabled;
    
    btn.classList.toggle('active', this.aiEnabled);
    
    if (this.aiEnabled) {
      this.showNotification('AI Mode ON', 'AI features activated', 'success');
    } else {
      this.showNotification('AI Mode OFF', 'AI features deactivated', 'info');
    }
  }
  
  toggleLiveShare() {
    const btn = document.getElementById('liveShareBtn');
    const active = btn.classList.toggle('active');
    
    if (active) {
      this.startLiveShare();
    } else {
      this.stopLiveShare();
    }
  }
  
  startLiveShare() {
    console.log('Live share activated');
    // Implement live sharing functionality
  }
  
  stopLiveShare() {
    console.log('Live share deactivated');
  }
  
  // Element Management
  addTextElement(text, options = {}) {
    const element = {
      id: Date.now() + Math.random(),
      type: 'text',
      text: text,
      x: options.x || 100,
      y: options.y || 100,
      fontSize: options.fontSize || 24,
      fontFamily: options.fontFamily || 'Inter',
      color: options.color || '#ffffff',
      align: options.align || 'left',
      effects: options.effects || [],
      outlineColor: options.outlineColor || '#000000'
    };
    
    this.draggableElements.push(element);
    this.createDraggableElement(element);
  }
  
  addStickerElement(content, x, y) {
    const element = {
      id: Date.now() + Math.random(),
      type: 'sticker',
      content: content,
      x: x || 100,
      y: y || 100,
      size: 48
    };
    
    this.draggableElements.push(element);
    this.createDraggableElement(element);
  }
  
  createDraggableElement(element) {
    const container = document.getElementById('interactiveElements');
    const el = document.createElement('div');
    el.className = `draggable-element draggable-${element.type}`;
    el.dataset.elementId = element.id;
    
    if (element.type === 'text') {
      el.textContent = element.text;
      el.style.fontSize = `${element.fontSize}px`;
      el.style.fontFamily = element.fontFamily;
      el.style.color = element.color;
    } else if (element.type === 'sticker') {
      el.textContent = element.content;
      el.style.fontSize = `${element.size}px`;
    }
    
    el.style.left = `${element.x}px`;
    el.style.top = `${element.y}px`;
    
    // Add control buttons
    const controls = document.createElement('div');
    controls.className = 'element-controls';
    controls.innerHTML = `
      <button class="element-control-btn edit" title="Edit">
        <i class="fas fa-edit"></i>
      </button>
      <button class="element-control-btn delete" title="Delete">
        <i class="fas fa-trash"></i>
      </button>
    `;
    
    el.appendChild(controls);
    container.appendChild(el);
    
    // Make draggable
    this.makeDraggable(el, element);
    
    // Add event listeners
    el.addEventListener('click', () => this.selectElement(element));
    el.querySelector('.edit').addEventListener('click', (e) => {
      e.stopPropagation();
      this.editElement(element);
    });
    el.querySelector('.delete').addEventListener('click', (e) => {
      e.stopPropagation();
      this.deleteElement(element.id);
    });
  }
  
  makeDraggable(el, element) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    
    el.onmousedown = dragMouseDown;
    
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
      
      const newTop = el.offsetTop - pos2;
      const newLeft = el.offsetLeft - pos1;
      
      el.style.top = newTop + "px";
      el.style.left = newLeft + "px";
      
      // Update element position
      element.x = newLeft;
      element.y = newTop;
    }
    
    function closeDragElement() {
      document.onmouseup = null;
      document.onmousemove = null;
    }
  }
  
  selectElement(element) {
    // Deselect previous
    document.querySelectorAll('.draggable-element').forEach(el => {
      el.classList.remove('selected');
    });
    
    // Select current
    const el = document.querySelector(`[data-element-id="${element.id}"]`);
    el.classList.add('selected');
    this.selectedElement = element;
  }
  
  editElement(element) {
    if (element.type === 'text') {
      this.openTextEditor(element);
    }
  }
  
  deleteElement(elementId) {
    // Remove from array
    this.draggableElements = this.draggableElements.filter(el => el.id !== elementId);
    
    // Remove from DOM
    const el = document.querySelector(`[data-element-id="${elementId}"]`);
    if (el) {
      el.remove();
    }
    
    // Clear selection
    if (this.selectedElement && this.selectedElement.id === elementId) {
      this.selectedElement = null;
    }
  }
  
  clearAllElements() {
    this.draggableElements = [];
    document.getElementById('interactiveElements').innerHTML = '';
    this.selectedElement = null;
  }
  
  // UI Management
  initializeStickerGrid() {
    const stickerCategories = {
      emoji: ['😀', '😍', '😎', '🤔', '😜', '🥳', '😇', '🤗', '😴', '🤪', '🥺', '😱'],
      hearts: ['❤️', '💕', '💖', '💗', '💓', '💝', '💘', '💟', '💯', '💋', '💌', '💐'],
      stars: ['⭐', '🌟', '✨', '💫', '🌠', '🎊', '🎉', '🌈', '☀️', '🌙', '⚡', '🔥'],
      party: ['🎉', '🎊', '🎈', '🎂', '🍾', '🥳', '🎭', '🎪', '🎨', '🎵', '🎸', '🎤']
    };
    
    this.stickerCategories = stickerCategories;
    this.switchStickerCategory('emoji');
  }
  
  switchStickerCategory(category) {
    // Update tabs
    document.querySelectorAll('.category-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.category === category);
    });
    
    // Update grid
    const grid = document.getElementById('stickerGrid');
    grid.innerHTML = '';
    
    if (this.stickerCategories[category]) {
      this.stickerCategories[category].forEach(sticker => {
        const item = document.createElement('div');
        item.className = 'sticker-item';
        item.textContent = sticker;
        item.addEventListener('click', () => {
          this.addStickerElement(sticker, 100 + Math.random() * 200, 100 + Math.random() * 200);
        });
        grid.appendChild(item);
      });
    }
  }
  
  // Modal Management
  openGallery() {
    const modal = document.getElementById('galleryModal');
    modal.classList.add('active');
    this.renderGallery();
  }
  
  closeGallery() {
    document.getElementById('galleryModal').classList.remove('active');
  }
  
  async renderGallery() {
    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = '<div class="loading-message">Đang tải...</div>';
    
    if (this.photos.length === 0) {
      grid.innerHTML = '<div class="no-photos">Chưa có ảnh nào. Hãy chụp ảnh đầu tiên!</div>';
      return;
    }
    
    grid.innerHTML = '';
    
    for (const photo of this.photos) {
      const item = document.createElement('div');
      item.className = 'gallery-item';
      
      // Get image URL (local or from Supabase)
      let imageUrl = photo.dataURL;
      if (photo.fromCloud && photo.filePath) {
        imageUrl = await this.getPhotoFromSupabase(photo);
      }
      
      item.innerHTML = `
        <img src="${imageUrl || 'https://via.placeholder.com/200x150?text=Loading'}" alt="Photo" loading="lazy">
        <div class="gallery-item-overlay">
          <div class="gallery-item-actions">
            <button onclick="photoboothApp.viewPhoto('${photo.id}')" title="View">
              <i class="fas fa-eye"></i>
            </button>
            <button onclick="photoboothApp.sharePhotoById('${photo.id}')" title="Share">
              <i class="fas fa-share"></i>
            </button>
            <button onclick="photoboothApp.downloadPhotoById('${photo.id}')" title="Download">
              <i class="fas fa-download"></i>
            </button>
            <button onclick="photoboothApp.deletePhotoById('${photo.id}')" title="Delete" class="delete">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
      
      grid.appendChild(item);
    }
  }
  
  async viewPhoto(photoId) {
    const photo = this.photos.find(p => p.id === photoId);
    if (photo) {
      this.showPreview(photo);
    }
  }
  
  async showPreview(photo) {
    const modal = document.getElementById('previewModal');
    const image = document.getElementById('previewImage');
    const date = document.getElementById('previewDate');
    const size = document.getElementById('previewSize');
    
    // Get image URL (local or from Supabase)
    let imageUrl = photo.dataURL;
    if (photo.fromCloud && photo.filePath) {
      imageUrl = await this.getPhotoFromSupabase(photo);
    }
    
    image.src = imageUrl || 'https://via.placeholder.com/400x300?text=Loading';
    date.textContent = new Date(photo.timestamp).toLocaleString('vi-VN');
    size.textContent = this.formatFileSize(photo.size);
    
    // Update favorite button
    const favoriteBtn = document.getElementById('favoriteBtn');
    const favoriteIcon = favoriteBtn.querySelector('i');
    if (photo.favorite) {
      favoriteIcon.className = 'fas fa-heart';
      favoriteBtn.style.color = '#ef4444';
    } else {
      favoriteIcon.className = 'far fa-heart';
      favoriteBtn.style.color = '';
    }
    
    modal.classList.add('active');
    this.currentPreviewPhoto = photo;
  }
  
  closePreview() {
    document.getElementById('previewModal').classList.remove('active');
    this.currentPreviewPhoto = null;
  }
  
  openTextEditor(element = null) {
    const modal = document.getElementById('textEditorModal');
    const textarea = document.getElementById('textInput');
    const fontSelect = document.getElementById('fontSelect');
    const fontSizeSlider = document.getElementById('fontSizeSlider');
    const fontSizeValue = document.getElementById('fontSizeValue');
    const colorPicker = document.getElementById('textColorPicker');
    
    if (element) {
      // Edit existing element
      textarea.value = element.text;
      fontSelect.value = element.fontFamily;
      fontSizeSlider.value = element.fontSize;
      fontSizeValue.textContent = `${element.fontSize}px`;
      colorPicker.value = element.color;
      this.editingElement = element;
    } else {
      // Create new element
      textarea.value = '';
      fontSelect.value = 'Inter';
      fontSizeSlider.value = '24';
      fontSizeValue.textContent = '24px';
      colorPicker.value = '#ffffff';
      this.editingElement = null;
    }
    
    modal.classList.add('active');
  }
  
  closeTextEditor() {
    document.getElementById('textEditorModal').classList.remove('active');
    this.editingElement = null;
  }
  
  applyText() {
    const text = document.getElementById('textInput').value.trim();
    if (!text) return;
    
    const fontFamily = document.getElementById('fontSelect').value;
    const fontSize = parseInt(document.getElementById('fontSizeSlider').value);
    const color = document.getElementById('textColorPicker').value;
    
    const effects = [];
    if (document.querySelector('.effect-btn[data-effect="shadow"]').classList.contains('active')) {
      effects.push('shadow');
    }
    if (document.querySelector('.effect-btn[data-effect="outline"]').classList.contains('active')) {
      effects.push('outline');
    }
    if (document.querySelector('.effect-btn[data-effect="glow"]').classList.contains('active')) {
      effects.push('glow');
    }
    
    if (this.editingElement) {
      // Update existing element
      this.editingElement.text = text;
      this.editingElement.fontFamily = fontFamily;
      this.editingElement.fontSize = fontSize;
      this.editingElement.color = color;
      this.editingElement.effects = effects;
      
      // Update DOM element
      const el = document.querySelector(`[data-element-id="${this.editingElement.id}"]`);
      if (el) {
        el.textContent = text;
        el.style.fontFamily = fontFamily;
        el.style.fontSize = `${fontSize}px`;
        el.style.color = color;
      }
    } else {
      // Create new element
      this.addTextElement(text, {
        fontFamily,
        fontSize,
        color,
        effects
      });
    }
    
    this.closeTextEditor();
  }
  
  openSettings() {
    const modal = document.getElementById('settingsModal');
    modal.classList.add('active');
    this.updateStorageInfo();
  }
  
  closeSettings() {
    document.getElementById('settingsModal').classList.remove('active');
  }
  
  switchSettingsTab(tab) {
    // Update tabs
    document.querySelectorAll('.settings-tab').forEach(tabEl => {
      tabEl.classList.toggle('active', tabEl.dataset.tab === tab);
    });
    
    // Update panels
    document.querySelectorAll('.settings-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === `${tab}Settings`);
    });
  }
  
  closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.classList.remove('active');
    });
  }
  
  // Settings Management
  applyTheme() {
    const theme = this.settings.theme;
    
    if (theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }
  
  applySettingChange(setting, value) {
    switch (setting) {
      case 'faceTracking':
        if (value) {
          this.initializeFaceTracking();
        } else {
          // Stop face tracking
        }
        break;
      case 'performanceMonitor':
        if (value) {
          this.startPerformanceMonitoring();
        } else {
          this.stopPerformanceMonitoring();
        }
        break;
    }
  }
  
  loadSettings() {
    try {
      const saved = localStorage.getItem('photobooth-settings');
      if (saved) {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
        this.applyTheme();
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }
  
  saveSettings() {
    try {
      localStorage.setItem('photobooth-settings', JSON.stringify(this.settings));
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }
  
  resetSettings() {
    if (confirm('Bạn có chắc chắn muốn khôi phục tất cả cài đặt về mặc định?')) {
      localStorage.removeItem('photobooth-settings');
      window.location.reload();
    }
  }
  
  exportSettings() {
    const dataStr = JSON.stringify(this.settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'photobooth-settings.json';
    link.click();
  }
  
  importSettings() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const settings = JSON.parse(event.target.result);
            this.settings = { ...this.settings, ...settings };
            this.saveSettings();
            this.showNotification('Cài đặt đã nhập', 'Settings imported successfully', 'success');
            window.location.reload();
          } catch (error) {
            this.showNotification('Lỗi nhập cài đặt', 'Invalid settings file', 'error');
          }
        };
        reader.readAsText(file);
      }
    };
    
    input.click();
  }
  
  updateStorageInfo() {
    // Calculate storage usage
    const photosData = localStorage.getItem('photobooth-photos') || '';
    const settingsData = localStorage.getItem('photobooth-settings') || '';
    const used = (photosData.length + settingsData.length) / 1024; // KB
    
    document.getElementById('storageUsed').textContent = `${used.toFixed(2)} KB`;
    
    // Estimate available storage (this is approximate)
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(estimate => {
        const available = (estimate.quota - estimate.usage) / (1024 * 1024); // MB
        document.getElementById('storageAvailable').textContent = `${available.toFixed(0)} MB`;
      });
    }
  }
  
  clearStorage() {
    if (confirm('Bạn có chắc chắn muốn xóa tất cả ảnh? Hành động này không thể hoàn tác.')) {
      localStorage.removeItem('photobooth-photos');
      localStorage.removeItem('photobooth-videos');
      this.photos = [];
      this.videos = [];
      this.updatePhotoCount();
      this.updateStorageInfo();
      this.showNotification('Đã xóa storage', 'All photos and videos deleted', 'success');
    }
  }
  
  // Performance Monitoring
  startPerformanceMonitoring() {
    if (!this.settings.performanceMonitor) return;
    
    this.performanceInterval = setInterval(() => {
      this.updatePerformanceStats();
    }, 1000);
  }
  
  stopPerformanceMonitoring() {
    if (this.performanceInterval) {
      clearInterval(this.performanceInterval);
      this.performanceInterval = null;
    }
  }
  
  updatePerformanceStats() {
    const now = performance.now();
    if (this.performanceStats.lastFrameTime) {
      const deltaTime = now - this.performanceStats.lastFrameTime;
      this.performanceStats.fps = 1000 / deltaTime;
      this.performanceStats.frameTime = deltaTime;
    }
    this.performanceStats.lastFrameTime = now;
    
    // Memory usage (if available)
    if (performance.memory) {
      this.performanceStats.memoryUsage = performance.memory.usedJSHeapSize / (1024 * 1024);
    }
    
    if (this.settings.debug) {
      console.log('Performance:', this.performanceStats);
    }
  }
  
  // Photo Actions
  async toggleFavorite() {
    if (!this.currentPreviewPhoto) return;
    
    const photo = this.currentPreviewPhoto;
    photo.favorite = !photo.favorite;
    
    // Update UI
    const favoriteBtn = document.getElementById('favoriteBtn');
    const favoriteIcon = favoriteBtn.querySelector('i');
    if (photo.favorite) {
      favoriteIcon.className = 'fas fa-heart';
      favoriteBtn.style.color = '#ef4444';
    } else {
      favoriteIcon.className = 'far fa-heart';
      favoriteBtn.style.color = '';
    }
    
    // Update local storage
    this.saveLocalPhotos();
    
    // Update Supabase if user is logged in
    if (this.user && photo.fromCloud) {
      try {
        const { error } = await this.supabase
          .from('photos')
          .update({ favorite: photo.favorite })
          .eq('id', photo.id)
          .eq('user_id', this.user.id);
          
        if (error) throw error;
        
        this.showNotification(
          photo.favorite ? 'Đã thêm vào yêu thích' : 'Đã xóa khỏi yêu thích',
          'Favorite status updated',
          'success'
        );
      } catch (error) {
        console.error('Failed to update favorite status:', error);
        // Revert local change
        photo.favorite = !photo.favorite;
        this.showNotification('Lỗi cập nhật', 'Failed to update favorite status', 'error');
      }
    }
  }
  
  async downloadPhoto() {
    if (!this.currentPreviewPhoto) return;
    
    const photo = this.currentPreviewPhoto;
    let imageUrl = photo.dataURL;
    
    // Get from Supabase if it's a cloud photo
    if (photo.fromCloud && photo.filePath) {
      imageUrl = await this.getPhotoFromSupabase(photo);
    }
    
    if (imageUrl) {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = `photobooth-${new Date(photo.timestamp).getTime()}.jpg`;
      link.click();
    }
  }
  
  async downloadPhotoById(photoId) {
    const photo = this.photos.find(p => p.id === photoId);
    if (photo) {
      this.currentPreviewPhoto = photo;
      await this.downloadPhoto();
    }
  }
  
  async sharePhoto() {
    if (!this.currentPreviewPhoto) return;
    
    const photo = this.currentPreviewPhoto;
    let imageUrl = photo.dataURL;
    
    // Get from Supabase if it's a cloud photo
    if (photo.fromCloud && photo.filePath) {
      imageUrl = await this.getPhotoFromSupabase(photo);
    }
    
    if (navigator.share && imageUrl) {
      try {
        // Convert URL to blob for sharing
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const file = new File([blob], 'photobooth-photo.jpg', { type: 'image/jpeg' });
        
        await navigator.share({
          title: 'Ảnh từ PhotoBooth Studio Pro',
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
  
  async sharePhotoById(photoId) {
    const photo = this.photos.find(p => p.id === photoId);
    if (photo) {
      this.currentPreviewPhoto = photo;
      await this.sharePhoto();
    }
  }
  
  fallbackShare() {
    // Show share options modal
    const shareOptions = document.getElementById('shareOptions');
    shareOptions.style.display = 'block';
    
    // Generate QR code (placeholder)
    const qrContainer = document.getElementById('qrCode');
    qrContainer.innerHTML = `
      <h4>Quét mã QR để xem ảnh</h4>
      <div style="width: 200px; height: 200px; background: #f0f0f0; display: flex; align-items: center; justify-content: center; margin: 1rem auto; border-radius: 12px;">
        <span style="font-size: 3rem;">📱</span>
      </div>
      <p style="font-size: 0.9rem; color: #666;">QR code functionality coming soon</p>
    `;
  }
  
  async deletePhoto() {
    if (!this.currentPreviewPhoto) return;
    
    if (confirm('Bạn có chắc chắn muốn xóa ảnh này?')) {
      await this.deletePhotoById(this.currentPreviewPhoto.id);
      this.closePreview();
    }
  }
  
  async deletePhotoById(photoId) {
    try {
      // Find photo
      const photoIndex = this.photos.findIndex(p => p.id === photoId);
      if (photoIndex === -1) return;
      
      const photo = this.photos[photoIndex];
      
      // Delete from Supabase if it's a cloud photo
      if (this.user && photo.fromCloud) {
        // Delete file from storage
        if (photo.filePath) {
          const { error: storageError } = await this.supabase.storage
            .from('photos')
            .remove([photo.filePath]);
            
          if (storageError) {
            console.warn('Failed to delete file from storage:', storageError);
          }
        }
        
        // Delete record from database
        const { error: dbError } = await this.supabase
          .from('photos')
          .delete()
          .eq('id', photoId)
          .eq('user_id', this.user.id);
          
        if (dbError) {
          console.warn('Failed to delete from database:', dbError);
        }
      }
      
      // Remove from local array
      this.photos.splice(photoIndex, 1);
      this.saveLocalPhotos();
      this.updatePhotoCount();
      
      this.showNotification('Đã xóa ảnh', 'Photo deleted successfully', 'success');
      
      // Refresh gallery if open
      if (document.getElementById('galleryModal').classList.contains('active')) {
        this.renderGallery();
      }
      
    } catch (error) {
      console.error('Failed to delete photo:', error);
      this.showNotification('Lỗi xóa ảnh', error.message, 'error');
    }
  }
  
  editPhoto() {
    // Placeholder for photo editing functionality
    this.showNotification('Chức năng chỉnh sửa', 'Photo editing coming soon', 'info');
  }
  
  // Gallery Actions
  toggleGallerySelectMode() {
    // Placeholder for multi-select functionality
    this.showNotification('Chế độ chọn nhiều', 'Multi-select mode coming soon', 'info');
  }
  
  uploadPhotos() {
    // Placeholder for manual photo upload
    this.showNotification('Tải lên thủ công', 'Manual upload coming soon', 'info');
  }
  
  // Utility Functions
  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  formatFileSize(bytes) {
    if (!bytes) return '0 Bytes';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }
  
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
  
  // Notification System
  showNotification(title, message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const iconMap = {
      success: 'fas fa-check-circle',
      error: 'fas fa-exclamation-circle',
      warning: 'fas fa-exclamation-triangle',
      info: 'fas fa-info-circle'
    };
    
    notification.innerHTML = `
      <div class="notification-icon ${type}">
        <i class="${iconMap[type]}"></i>
      </div>
      <div class="notification-content">
        <div class="notification-title">${title}</div>
        <div class="notification-message">${message}</div>
      </div>
      <button class="notification-close">
        <i class="fas fa-times"></i>
      </button>
    `;
    
    // Add close functionality
    notification.querySelector('.notification-close').addEventListener('click', () => {
      notification.remove();
    });
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 5000);
    
    container.appendChild(notification);
  }
  
  // AI Features (Placeholder)
  async enhanceWithAI(photo) {
    // Placeholder for AI enhancement
    console.log('Enhancing photo with AI:', photo.id);
  }
  
  async applyAIFeature(feature) {
    this.showNotification('AI Feature', `Applying ${feature}...`, 'info');
    
    switch (feature) {
      case 'enhance':
        // Auto enhance
        break;
      case 'background':
        // Background removal
        break;
      case 'style':
        // Style transfer
        break;
      case 'retouch':
        // Portrait retouch
        break;
    }
  }
  
  // Gallery Management
  updateGalleryPreview(photo) {
    const preview = document.getElementById('lastPhotoThumb');
    const fallback = preview.nextElementSibling;
    
    if (photo && photo.dataURL) {
      preview.src = photo.dataURL;
      preview.classList.add('loaded');
      preview.style.display = 'block';
      fallback.style.display = 'none';
    } else {
      preview.style.display = 'none';
      fallback.style.display = 'flex';
    }
  }
  
  showBurstPreview(photos) {
    // For now, show the first photo
    this.showPreview(photos[0]);
  }
  
  showVideoPreview(video) {
    // Placeholder for video preview
    this.showNotification('Video đã lưu', `Duration: ${Math.round(video.duration/1000)}s`, 'success');
  }
  
  async createGif(frames) {
    // Placeholder for GIF creation
    // In production, you would use a GIF encoder library
    return frames[frames.length - 1]; // Return last frame as placeholder
  }
  
  async createCollage(photos) {
    // Create a collage canvas
    const collageCanvas = document.createElement('canvas');
    const collageCtx = collageCanvas.getContext('2d');
    
    const photoWidth = 300;
    const photoHeight = 225;
    const spacing = 10;
    
    collageCanvas.width = (photoWidth * 2) + (spacing * 3);
    collageCanvas.height = (photoHeight * 2) + (spacing * 3);
    
    // White background
    collageCtx.fillStyle = 'white';
    collageCtx.fillRect(0, 0, collageCanvas.width, collageCanvas.height);
    
    // Draw photos in 2x2 grid
    photos.forEach((photo, index) => {
      const img = new Image();
      img.onload = () => {
        const row = Math.floor(index / 2);
        const col = index % 2;
        const x = spacing + (col * (photoWidth + spacing));
        const y = spacing + (row * (photoHeight + spacing));
        
        collageCtx.drawImage(img, x, y, photoWidth, photoHeight);
      };
      img.src = photo.dataURL;
    });
    
    return new Promise(resolve => {
      collageCanvas.toBlob(blob => {
        const collage = {
          id: Date.now() + Math.random(),
          blob: blob,
          dataURL: URL.createObjectURL(blob),
          timestamp: new Date().toISOString(),
          mode: 'collage',
          captureMode: 'collage',
          frame: this.currentFrame,
          filter: this.currentFilter,
          effect: this.currentEffect,
          size: blob.size,
          dimensions: {
            width: collageCanvas.width,
            height: collageCanvas.height
          }
        };
        resolve(collage);
      }, 'image/jpeg', this.settings.quality);
    });
  }
  
  toggleStickerPanel() {
    // Placeholder for sticker panel toggle
    this.showNotification('Sticker Panel', 'Use category tabs to browse stickers', 'info');
  }
  
  // Undo/Redo Functionality
  undo() {
    // Implement undo functionality
    console.log('Undo action');
    this.showNotification('Hoàn tác', 'Undo functionality coming soon', 'info');
  }
  
  redo() {
    // Implement redo functionality
    console.log('Redo action');
    this.showNotification('Làm lại', 'Redo functionality coming soon', 'info');
  }
  
  // Cleanup
  destroy() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    
    if (this.performanceInterval) {
      clearInterval(this.performanceInterval);
    }
    
    if (this.particleSystem) {
      this.particleSystem.stop();
    }
  }
}

// Particle System Class
class ParticleSystem {
  constructor(container) {
    this.container = container;
    this.particles = [];
    this.animationFrame = null;
    this.isActive = false;
  }
  
  start(type) {
    this.stop();
    this.type = type;
    this.isActive = true;
    this.createParticles();
    this.animate();
  }
  
  stop() {
    this.isActive = false;
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    this.particles = [];
    this.container.innerHTML = '';
  }
  
  createParticles() {
    const particleCount = this.getParticleCount();
    
    for (let i = 0; i < particleCount; i++) {
      this.createParticle();
    }
  }
  
  getParticleCount() {
    switch (this.type) {
      case 'sparkles': return 50;
      case 'snow': return 100;
      case 'hearts': return 20;
      case 'confetti': return 80;
      default: return 30;
    }
  }
  
  createParticle() {
    const particle = document.createElement('div');
    particle.className = `particle particle-${this.type}`;
    particle.style.position = 'absolute';
    particle.style.pointerEvents = 'none';
    particle.style.zIndex = '1';
    
    // Set initial properties based on type
    switch (this.type) {
      case 'sparkles':
        particle.textContent = '✨';
        particle.style.fontSize = '20px';
        break;
      case 'snow':
        particle.textContent = '❄️';
        particle.style.fontSize = '16px';
        break;
      case 'hearts':
        particle.textContent = '💖';
        particle.style.fontSize = '24px';
        break;
      case 'confetti':
        particle.style.backgroundColor = this.getRandomColor();
        particle.style.width = '8px';
        particle.style.height = '8px';
        particle.style.borderRadius = '2px';
        break;
    }
    
    // Random initial position and animation properties
    particle.style.left = Math.random() * 100 + '%';
    particle.style.top = '-50px';
    particle.style.animationDelay = Math.random() * 2 + 's';
    particle.style.animationDuration = (Math.random() * 3 + 2) + 's';
    particle.style.animation = `particleFall ${particle.style.animationDuration} linear infinite ${particle.style.animationDelay}`;
    
    this.container.appendChild(particle);
    this.particles.push(particle);
    
    // Remove particle after animation
    setTimeout(() => {
      if (particle.parentNode) {
        particle.parentNode.removeChild(particle);
      }
      const index = this.particles.indexOf(particle);
      if (index > -1) {
        this.particles.splice(index, 1);
      }
    }, 5000);
  }
  
  getRandomColor() {
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3'];
    return colors[Math.floor(Math.random() * colors.length)];
  }
  
  animate() {
    if (!this.isActive) return;
    
    // Continuously create new particles
    if (Math.random() < 0.1) {
      this.createParticle();
    }
    
    this.animationFrame = requestAnimationFrame(() => this.animate());
  }
}

// Add CSS for particle animation
const particleCSS = `
@keyframes particleFall {
  to {
    transform: translateY(100vh) rotate(360deg);
    opacity: 0;
  }
}
`;

const style = document.createElement('style');
style.textContent = particleCSS;
document.head.appendChild(style);

// Initialize the app
let photoboothApp;

document.addEventListener('DOMContentLoaded', () => {
  photoboothApp = new PhotoboothStudioPro();
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
  if (document.hidden && photoboothApp) {
    photoboothApp.isCapturing = false;
  }
});

// Handle beforeunload
window.addEventListener('beforeunload', () => {
  if (photoboothApp) {
    photoboothApp.destroy();
  }
});

// Service Worker Registration (for PWA)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
    .then(registration => console.log('SW registered:', registration))
    .catch(error => console.log('SW registration failed:', error));
}