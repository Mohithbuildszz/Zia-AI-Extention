'use strict';

const fs = require('fs/promises');
const path = require('path');

const IGNORED_DIRECTORIES = new Set([
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage',
    '.next',
    '.venv',
    'venv'
]);

const IGNORED_FILES = new Set([
    'package-lock.json',
    'yarn.lock',
    'pnpm-lock.yaml'
]);

class WorkspaceEditService {
    constructor(workspaceRoot, approvalService) {
        this.workspaceRoot = path.resolve(workspaceRoot);
        this.approvalService = approvalService;
    }

    async searchReplace(searchText, replaceText) {
        if (typeof replaceText !== 'string') {
    throw new Error('replaceText must be a string.');
}
        if (!searchText) {
            throw new Error('searchText is required.');
        }

        const files = await this._collectFiles(
            this.workspaceRoot
        );

        const proposals = [];

        for (const fullPath of files) {
            const content = await fs.readFile(
                fullPath,
                'utf8'
            );

            if (!content.includes(searchText)) {
                continue;
            }

            const updatedContent = content.replaceAll(
                searchText,
                replaceText
            );

            const relativePath = path.relative(
                this.workspaceRoot,
                fullPath
            );

            const proposal =
                await this.approvalService.createProposal(
                    relativePath,
                    updatedContent
                );

            proposals.push(proposal);
        }

        return {
            success: true,
            message: proposals.length
                ? 'Changes prepared. Waiting for user approval.'
                : 'No matching text found.',
            proposals
        };
    }

    async _collectFiles(directory) {
        const results = [];

        const entries = await fs.readdir(
            directory,
            { withFileTypes: true }
        );

        for (const entry of entries) {
            const fullPath = path.join(
                directory,
                entry.name
            );

            if (entry.isDirectory()) {
                if (
                    IGNORED_DIRECTORIES.has(
                        entry.name
                    )
                ) {
                    continue;
                }

                results.push(
                    ...await this._collectFiles(fullPath)
                );

                continue;
            }

            if (
                !entry.isFile() ||
                IGNORED_FILES.has(entry.name)
            ) {
                continue;
            }

            // Skip binary files.
            if (
                /\.(png|jpg|jpeg|gif|webp|ico|pdf|zip|exe|dll|so|woff|woff2)$/i
                    .test(entry.name)
            ) {
                continue;
            }
try {
    const stats = await fs.stat(fullPath);

    // Skip files larger than 1 MB.
    if (stats.size > 1024 * 1024) {
        continue;
    }
} catch (error) {
    console.warn(
        `Skipping unreadable file: ${fullPath}`,
        error.message
    );
    continue;
}
            results.push(fullPath);
        }

        return results;
    }
}

module.exports = WorkspaceEditService;