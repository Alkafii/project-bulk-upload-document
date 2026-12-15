import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ejs from "ejs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);

const requiredPaths = [
    "index.js",
    "package.json",
    "package-lock.json",
    "config",
    "middleware",
    "routes",
    "services",
    "utils",
    "views",
    "public"
];

const ignoredDirectories = new Set([
    "node_modules",
    ".git",
    "data",
    "coverage",
    "dist"
]);

const errors = [];
const javascriptFiles = [];
const ejsFiles = [];

function checkRequiredPaths() {
    for (const relativePath of requiredPaths) {
        const absolutePath = path.join(rootDir, relativePath);

        if (!fs.existsSync(absolutePath)) {
            errors.push(`Missing required path: ${relativePath}`);
        }
    }
}

function collectFiles(directory) {
    if (!fs.existsSync(directory)) return;

    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.isDirectory() && ignoredDirectories.has(entry.name)) {
            continue;
        }

        const absolutePath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            collectFiles(absolutePath);
            continue;
        }

        if (!entry.isFile()) continue;

        if (/\.(?:js|mjs|cjs)$/i.test(entry.name)) {
            javascriptFiles.push(absolutePath);
        } else if (/\.ejs$/i.test(entry.name)) {
            ejsFiles.push(absolutePath);
        }
    }
}

function validatePackageFiles() {
    try {
        const packageJson = JSON.parse(
            fs.readFileSync(path.join(rootDir, "package.json"), "utf8")
        );

        const lockJson = JSON.parse(
            fs.readFileSync(path.join(rootDir, "package-lock.json"), "utf8")
        );

        if (lockJson.name && lockJson.name !== packageJson.name) {
            errors.push("package-lock.json name does not match package.json.");
        }

        const packageDependencies = packageJson.dependencies || {};
        const lockDependencies = lockJson.packages?.[""]?.dependencies || {};

        for (const [name, version] of Object.entries(packageDependencies)) {
            if (lockDependencies[name] !== version) {
                errors.push(
                    `Dependency mismatch in package-lock.json: ${name}`
                );
            }
        }

        for (const name of Object.keys(packageDependencies)) {
            try {
                require.resolve(name);
            } catch {
                errors.push(`Dependency is not installed: ${name}`);
            }
        }
    } catch (error) {
        errors.push(`Package configuration error: ${error.message}`);
    }
}

function validateJavaScript() {
    for (const file of javascriptFiles) {
        const result = spawnSync(
            process.execPath,
            ["--check", file],
            { encoding: "utf8" }
        );

        if (result.status !== 0) {
            const relativePath = path.relative(rootDir, file);
            errors.push(
                `JavaScript syntax error in ${relativePath}:\n${result.stderr || result.stdout}`
            );
        }
    }
}

function validateEjs() {
    for (const file of ejsFiles) {
        try {
            const source = fs.readFileSync(file, "utf8");
            ejs.compile(source, {
                filename: file
            });
        } catch (error) {
            errors.push(
                `EJS template error in ${path.relative(rootDir, file)}: ${error.message}`
            );
        }
    }
}

console.log("\nRunning deployment readiness checks...\n");

checkRequiredPaths();
validatePackageFiles();

collectFiles(rootDir);
validateJavaScript();
validateEjs();

console.log(`JavaScript files checked: ${javascriptFiles.length}`);
console.log(`EJS templates checked:   ${ejsFiles.length}`);

if (errors.length > 0) {
    console.error(`\nBuild failed with ${errors.length} issue(s):\n`);

    for (const error of errors) {
        console.error(`- ${error}`);
    }

    process.exitCode = 1;
} else {
    console.log("\nBuild check passed.");
    console.log("Application is ready for the next deployment preparation step.");
}
