'use strict';

const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

class EditApprovalService {
    constructor(workspaceRoot) {
        this.workspaceRoot = path.resolve(workspaceRoot);
        this.pendingChanges = new Map();
    }

    _resolvePath(relativePath) {
        if (!relativePath || typeof relativePath !== 'string') {
            throw new Error('A valid file path is required.');
        }
        const fullPath = path.resolve(this.workspaceRoot,relativePath);
        const relative = path.relative(
            this.workspaceRoot,
            fullPath
        );

        if (relative.startsWith('..') || path.isAbsolute(relative)) {
            throw new Error('File path is outside the workspace.');
        }
        return fullPath;
    }
    
    async createProposal(relativePath, newContent) {
          if (typeof newContent !== 'string') {
        throw new Error('Proposed content must be a string.');
    }
        const fullPath = this._resolvePath(relativePath);
        let originalContent = '';
        let fileExists = true;
        try {
            originalContent = await fs.readFile(
                fullPath,
                'utf8'
            );
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }

            fileExists = false;
        }

        const proposalId = crypto.randomUUID();

        const proposal = {
            id: proposalId,
            relativePath,
            fullPath,
            originalContent,
            proposedContent: newContent,
            fileExists,
            createdAt: Date.now(),
            status: 'pending'
        };

        this.pendingChanges.set(proposalId,proposal);
        return {
            id: proposalId,
            relativePath,
            originalContent,
            proposedContent: newContent,
            fileExists,
            status: 'pending'
        };
    }

    getProposal(proposalId) {
        return this.pendingChanges.get(proposalId);
    }

    getPendingProposals() {
        return Array.from( this.pendingChanges.values() ).filter(proposal => proposal.status === 'pending');
    }

    async approve(proposalId) {
        const proposal = this.getProposal(proposalId);

        if (!proposal) {
            throw new Error('Proposal not found.');
        }

        if (proposal.status !== 'pending') {
            throw new Error(
                'This proposal has already been handled.'
            );
        }

        const currentPath = this._resolvePath(
            proposal.relativePath
        );

        let currentContent = '';
        let existsNow = true;

        try {
            currentContent = await fs.readFile(
                currentPath,
                'utf8'
            );
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }

            existsNow = false;
        }

        // Do not overwrite a file changed since the proposal.
        if (
            existsNow !== proposal.fileExists ||
            currentContent !== proposal.originalContent
        ) {
            throw new Error(
                'File changed after the proposal was created. ' +
                'Please generate a fresh proposal.'
            );
        }

        await fs.mkdir(
            path.dirname(currentPath),
            { recursive: true }
        );

        await fs.writeFile(
            currentPath,
            proposal.proposedContent,
            'utf8'
        );

        proposal.status = 'approved';

        return {
            success: true,
            relativePath: proposal.relativePath,
            fullPath: currentPath
        };
    }

    reject(proposalId) {
        const proposal = this.getProposal(proposalId);

        if (!proposal) {
            throw new Error('Proposal not found.');
        }

        proposal.status = 'rejected';

        return {
            success: true,
            relativePath: proposal.relativePath
        };
    }
}

module.exports = EditApprovalService;