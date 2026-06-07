import {
	getCameraErrorMessage,
	logError
} from '../core/utils.js';

class CameraService {
	constructor() {
		this.stream = null;
		this.video = null;
		this.canvas = null;
		this.config = null;
		this.targetFPS = 30;

		this.initializeElements();
		this.init();
	}

	// TODO [Basic] Implementasikan metode untuk menginisialisasi elemen DOM yang diperlukan
	initializeElements() {

		this.video = document.getElementById("videoElement");
		this.canvas = document.getElementById("canvasElement");
		this.cameraSelect = document.getElementById("camera-select");
		this.captureBtn = document.getElementById("btn-toggle");
		this.fpsSelect = document.getElementById("fps-slider");
	}

	async init() {
		this.bindEvents();
		await this.loadCameras();
	}

	bindEvents() {
		if (this.fpsSelect) {
			this.fpsSelect.onchange = () => this.targetFPS = parseInt(this.fpsSelect.value);
		}
	}

	// TODO [Basic] Implementasikan metode untuk memuat daftar kamera yang tersedia
	async loadCameras() {
		try {
			await navigator.mediaDevices.getUserMedia({ video: true });

			const devices = await navigator.mediaDevices.enumerateDevices();
			const cameras = devices.filter((device) => device.kind === "videoinput");

			if (cameras.length === 0) {
				this.cameraSelect.innerHTML = "<option>Kamera tidak ditemukan</option>";
				this.captureBtn.disabled = true;
				return;
			}

			cameras.forEach((camera, index) => {
				const option = document.createElement("option");
				option.value = camera.deviceId;
				option.textContent = camera.label || `Kamera ${index + 1}`;
				this.cameraSelect.appendChild(option);
			});

			this.cameraSelect.disabled = false;
			this.captureBtn.disabled = cameras.length === 0;

		 } catch (error) {
			 logError('Gagal memuat kamera', error);
			if (this.captureBtn) {
				this.captureBtn.disabled = true;
			}
			throw new Error(`Akses kamera gagal: ${error.message}`);
		}
	}

	// TODO [Basic] Implementasikan metode untuk memulai kamera dengan constraints yang sesuai
	async startCamera() {
		const isMobile = navigator.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
		try {
			if (this.captureBtn) {
				this.captureBtn.disabled = true;
			}
			
			const deviceList = this.cameraSelect.value ? { ideal: this.cameraSelect.value } : undefined;
			const facingMode = isMobile ? "environment" : "user";
			this.stream = await navigator.mediaDevices.getUserMedia({
				video: {
					deviceId: deviceList,
					width: { ideal: isMobile ? 480 : 640},
					height: { ideal: isMobile ? 640 : 480},
					facingMode,
					frameRate: { ideal: this.targetFPS},
				}
			});

			this.video.srcObject = this.stream;
			await this.video.play();

		} catch (error) {
			logError('Gagal memulai kamera', error);
			const errorMessage = getCameraErrorMessage(error);
			throw new Error(errorMessage);
		} finally {
			if (this.captureBtn) {
				this.captureBtn.disabled = false;
			}
		}
	}

	// TODO [Basic] Implementasikan metode untuk menghentikan kamera
	stopCamera() {
		if (this.stream) {
			this.stream.getTracks().forEach(track => track.stop());
			this.stream = null;
			this.video.srcObject = null;
		}
	}

	// TODO [Basic] Periksa apakah kamera sedang aktif
	isActive() {
		return !!(this.stream && this.stream.active);
	}

	// TODO [Basic] Periksa apakah kamera siap untuk digunakan
	isReady() {
		if (!this.video || !this.stream || !this.isActive()) {
			return false;
		}

		return true;
	}

	destroy() {
		this.stopCamera();
	}
}

export default CameraService;
