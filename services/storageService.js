import fs from "node:fs/promises";
import path from "node:path";

import { STORAGE_ROOT } from "../config/storage.js";

export function getSafeStoragePath(...segments) {
    const absolutePath = path.resolve(STORAGE_ROOT, ...segments);
    const relativePath = path.relative(STORAGE_ROOT, absolutePath);

    if (
        !relativePath ||
        relativePath.startsWith("..") ||
        path.isAbsolute(relativePath)
    ) {
        throw new Error("Lokasi file di luar direktori storage.");
    }

    return absolutePath;
}

export async function removeStoragePath(targetPath, recursive = false) {
    await fs.rm(targetPath, {
        recursive,
        force: true,
        maxRetries: 10,
        retryDelay: 300
    });
}

export async function restoreQuarantinedPaths(items = []) {
    for (const item of [...items].reverse()) {
        try {
            await fs.rename(item.quarantinePath, item.originalPath);
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error(
                    "GAGAL MEMULIHKAN FILE DARI KARANTINA:",
                    item,
                    error
                );
            }
        }
    }
}
