import {
	type EncryptedPostPayload,
	IV_BYTES,
	PAYLOAD_VERSION,
	PBKDF2_ITERATIONS,
	SALT_BYTES,
} from "./encrypted-format";

/**
 * 构建期加密：把渲染好的正文 HTML 加密成 Pages 上可直接解密的载荷。
 *
 * 这是「CMS 友好模式」用的：frontmatter 里填了 password 就调用它，
 * 参数与 scripts/lock-post.mjs 完全一致（PBKDF2-SHA256 60 万次 + AES-256-GCM）。
 * 只在服务端（.astro frontmatter）调用，不要被浏览器端组件引用。
 */
const webcrypto = globalThis.crypto;

function toBase64(bytes: Uint8Array): string {
	return Buffer.from(bytes).toString("base64");
}

export async function encryptPostContent(
	plaintext: string,
	password: string,
): Promise<EncryptedPostPayload> {
	const salt = webcrypto.getRandomValues(new Uint8Array(SALT_BYTES));
	const iv = webcrypto.getRandomValues(new Uint8Array(IV_BYTES));

	const baseKey = await webcrypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(password),
		"PBKDF2",
		false,
		["deriveKey"],
	);
	const key = await webcrypto.subtle.deriveKey(
		{ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
		baseKey,
		{ name: "AES-GCM", length: 256 },
		false,
		["encrypt"],
	);
	const ciphertext = await webcrypto.subtle.encrypt(
		{ name: "AES-GCM", iv, tagLength: 128 },
		key,
		new TextEncoder().encode(plaintext),
	);

	return {
		v: PAYLOAD_VERSION,
		alg: "AES-GCM",
		kdf: "PBKDF2-SHA256",
		iter: PBKDF2_ITERATIONS,
		salt: toBase64(salt),
		iv: toBase64(iv),
		ct: toBase64(new Uint8Array(ciphertext)),
	};
}
