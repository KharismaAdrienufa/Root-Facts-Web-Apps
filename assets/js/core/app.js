import UIHandler from '../ui/ui.handler.js';
import { APP_CONFIG } from './config.js';
import { logError } from './utils.js';
import CameraService from '../services/camera.service.js';
import DetectionService from '../services/detection.service.js';
import FunFactService from '../services/facts.service.js';

class RootFactsApp {
	constructor() {
		this.detector = null;
		this.camera = null;
		this.funFactGenerator = null;
		this.ui = new UIHandler();
		this.isRunning = false;
		this.currentLoopId = null;
		this.config = APP_CONFIG;
		this.currentFunFact = '';

		this.ui.disableButton();

		this.initializeElements()
		this.bindEvents();
		this.init();
		// TODO [Basic] Panggil registerServiceWorker()
	}

	initializeElements() {
		this.toggleBtn = document.getElementById("btn-toggle");
		this.video = document.getElementById("videoElement");
		this.canvas = document.getElementById("canvasElement");
		this.predictionLabel = document.getElementById("detected-name");
		this.confidenceFill = document.getElementById("confidence-fill");
		this.predictionConfidence = document.getElementById("detected-confidence");
	}

	// TODO [Basic] Bind toggle camera event dengan nama onToggleCamera
	// TODO [Basic] Bind camera change event dengan nama onCameraChange

	bindEvents() {
		this.video.addEventListener("loadeddata", () => {
			this.canvas.width = this.video.videoWidth;
			this.canvas.height = this.video.videoHeight;
		})

		this.ui.bindEvents({
			onToggleCamera: () => this.toggleCamera()
		});
	}
	
	// TODO [Basic] Lengkapi inisialisasi kemampuan aplikasi
	async init() {
		try {
			this.ui.updateHeaderStatus("Loading model");
			this.camera = new CameraService();
			this.detector = new DetectionService();
			this.funFactGenerator = new FunFactService();

			await this.detector.loadModel();

			this.ui.updateHeaderStatus("Ready");
			this.ui.enableButton();
		} catch (error) {
			logError('Gagal menginisialisasi aplikasi', error);
			this.ui.updateHeaderStatus('Error', false);
			this.ui.showError(`Gagal menginisialisasi: ${error.message}`);
			this.ui.disableButton();
		}
	}


	// TODO [Basic] Buatlah berkas sw.js di root project dan konfigurasikan precaching di dalamnya menggunakan Workbox
	// TODO [Basic] Registrasikan Service Worker

	// TODO [Basic] Implementasikan metode untuk mengaktifkan atau menonaktifkan kamera
	toggleCamera() {
		if (this.isRunning) {
			this.stopCamera();
		} else {
			this.startCamera();
		}
	}

	// TODO [Basic] Implementasikan metode untuk memulai kamera
	async startCamera() {
		this.isRunning = true;
		await this.camera.startCamera();
		this.ui.updateCameraUI(true);
		this.ui.switchToState("result");

		if (this.isRunning) {
			if (this.video.videoWidth && this.video.videoHeight) {
				this.canvas.width = this.video.videoWidth;
				this.canvas.height = this.video.videoHeight;
			}
			this.startDetection();
		}
	}

	// TODO [Basic] Implementasikan metode untuk menghentikan kamera
	stopCamera() {
		this.stopDetection();
		this.isRunning = false;
		this.camera.stopCamera();
		this.ui.updateCameraUI(false);
		this.ui.switchToState("idle");
		this.ui.enableButton();
		this.detectedLabel = null;
	}

	async predict() {
		if (!this.isRunning || !this.camera.isReady() || !this.detector.isLoaded()) {
			return;
		}

		try {
			const ctx = this.canvas.getContext("2d");
			ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
			const result = await this.detector.predict(this.canvas);

			if (result && this.isRunning) {
				this.ui.showResults(result, this.currentFunFact ? { funFact: this.currentFunFact } : null);
				
				if (result.confidence > 70) {
					await this.generateAndShowResults(result);
				}
			}

		} catch (error) {
			logError('Gagal menginisialisasi aplikasi', error);
		}

		if (this.isRunning) {
			this.currentLoopId = requestAnimationFrame(() => this.detectLoop(this.currentLoopId));
		}
	}

	// TODO [Basic] Implementasikan metode untuk memulai deteksi
	startDetection() {
		this.isRunning = true;

		if (this.currentLoopId) {
			cancelAnimationFrame(this.currentLoopId);
		}

		this.currentLoopId = requestAnimationFrame(() => this.predict());
	}

	// TODO [Basic] Implementasikan metode untuk menghentikan deteksi
	stopDetection() {
		this.isRunning = false;
		if (this.currentLoopId) {
			cancelAnimationFrame(this.currentLoopId);
			this.currentLoopId = null;
		}
		this.ui.updateCameraUI(false);
		this.ui.switchToState("idle");
	}

	// TODO [Basic] Implementasikan metode deteksi utama
	async detectLoop(loopId) {
		if (this.isRunning && this.currentLoopId === loopId) {
			await this.predict();
		}
	}

	// TODO [Basic] Implementasikan metode untuk menghasilkan dan menampilkan fun fact
	async generateAndShowResults(detectionResult) {
		try {
			this.ui.updateFunFactState("loading");

			this.currentFunFact = await this.funFactGenerator.generateFunFact(detectionResult.className);
			
			if (this.currentFunFact) {
				this.ui.updateFunFactState("success", { funFact: this.currentFunFact });
			}

		} catch (error) {
			logError('Gagal menampilkan hasil', error);
			this.ui.updateFunFactState('error');
		}
	}

	destroy() {
		this.stopDetection();
		this.camera.destroy();
		this.detector.dispose();
	}
}

document.addEventListener('DOMContentLoaded', () => {
	const app = new RootFactsApp();

	if (typeof lucide !== 'undefined') {
		lucide.createIcons();
	}

	window.addEventListener("beforeunload", () => app.destroy());
});

export default RootFactsApp;
