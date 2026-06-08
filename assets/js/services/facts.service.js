import { logError } from '../core/utils.js';

class FunFactService {
	constructor() {
		this.generator = null;
		this.isModelLoaded = false;
		this.isGenerating = false;
		this.config = null;
		this.currentBackend = null;
	}

	// TODO [Basic] Implementasikan metode untuk memuat model Transformers.js
	async loadModel() {
		try {
			const { pipeline } = await import ('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
			this.generator = await pipeline(
				'text2text-generation',
				'Xenova/LaMini-Flan-T5-77M',
				{ dtype: "q4" },
			);

			this.isModelLoaded = true;

			return { success: true, model: 'Xenova/LaMini-Flan-T5-77M'};
		} catch (error) {
			logError('Error loading Transformers.js model', error);
			throw new Error(`Failed to load FunFact model: ${error.message}`);
		}
	}

	// TODO [Basic] Implementasikan metode untuk menghasilkan fun fact tentang sayuran
	// TODO [Basic] Tambahkan validasi untuk maksimum panjang input dan pembersihan input terhadap karakter khusus untuk mengatasi prompt injection
	async generateFunFact(vegetable, tone = 'normal') {
		if (!this.isModelLoaded || this.isGenerating) {
			throw new Error('Model belum siap atau sedang menghasilkan fakta');
		}

		if (!vegetable || typeof vegetable !== 'string') {
			throw new Error('Nama sayuran yang valid diperlukan');
		}

		try {
			const max_veg_length = 30;
			
			vegetable = vegetable
				.replace(/[|]{2,}/g, '')          // Hapus ||| (separator injection)
				.replace(/[#=]{2,}/g, '')         // Hapus ###, == (marker section)
				.replace(/(--|\+\+|``)/g, '')     // Hapus --, ++, `` (marker kode)
				.replace(/\n/g, ' ')              // Hapus newline
				.trim();

			if (!vegetable || vegetable.length > max_veg_length) {
				this.isGenerating = false;
				throw new Error("Maksimal input vegetable tercapai");
			}

			const prompt = `Write some funfact that you know about ${vegetable}`;

			const result = await this.generator(prompt, {
				max_new_tokens: 150,
				temperature: 0.8,
				do_sample: true,
				top_p: 0.9, 
			});

			console.log(result);

		} catch (error) {
			logError('Error generating fun fact', error);
			throw new Error(`Failed to generate fun fact: ${error.message}`);
		} finally {
			this.isGenerating = false;
		}
	}

	// TODO [Basic] Periksa apakah model siap dan tidak sedang menghasilkan fakta
	isReady() {
		return this.isModelLoaded && this.generator;
	}
}

export default FunFactService;
