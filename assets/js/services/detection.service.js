import { logError, validateModelMetadata } from '../core/utils.js';

class DetectionService {
	constructor() {
		this.model = null;
		this.labels = [];
		this.config = null;
	}

	// TODO [Basic] Implementasikan metode untuk memuat model TensorFlow.js
	// TODO [Basic] Gunakan validateModelMetadata() untuk memeriksa metadata model
	async loadModel() {
		try {
			const [metadata, model] = await Promise.all([
				fetch("./model/metadata.json").then(r => r.json()),
				tf.loadLayersModel("./model/model.json")
			]);

			if (!validateModelMetadata(metadata)) {
				throw new Error("Metadata not found");
			}

			this.labels = metadata.labels;
			this.model = model;

			return { success: true, labels: this.labels };
		 } catch (error) {
			logError('Failed to load model', error);
			throw new Error(`Failed to load model: ${error.message}`);
		}
	}

	// TODO [Basic] Implementasikan metode untuk melakukan prediksi pada elemen gambar
	async predict(imageElement) {
		if (!this.model) {
			throw new Error("Failed to load model");
		}

		const tensor = tf.tidy(() => 
		tf.browser.fromPixels(imageElement)
			.resizeBilinear([224, 224])
			.div(255.0)
			.expandDims(0)
		);

		const predictions = this.model.predict(tensor);

		try {
			const values = await predictions.data();

			const maxIndex = values.indexOf(Math.max(...values));
			const result = {
				className: this.labels[maxIndex],
				confidence: Math.round(values[maxIndex] * 100)
			};

			return result;

		} catch (error) {
			logError('Prediction error', error);
			throw new Error(`Prediksi gagal: ${error.message}`);
		} finally {
			// TODO [Basic] Dispose tensor dan predictions untuk menghindari memory leak
			tensor.dispose();
			predictions.dispose();
		}
	}

	// TODO [Basic] Periksa apakah model sudah dimuat
	isLoaded() {
		return !!this.model;
	}

	dispose() {
		if (this.model) {
			this.model.dispose();
			this.model = null;
		}
	}
}

export default DetectionService;
