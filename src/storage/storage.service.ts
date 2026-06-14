import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { FirebaseService } from '../firebase/firebase.service';

@Injectable()
export class StorageService {
  constructor(private readonly firebase: FirebaseService) {}

  async uploadFile(
    path: string,
    buffer: Buffer,
    contentType?: string,
  ): Promise<string> {
    const normalizedPath = path.replace(/^\/+/, '');
    const bucket = this.firebase.getBucket();
    const file = bucket.file(normalizedPath);
    const downloadToken = randomUUID();

    await file.save(buffer, {
      metadata: {
        contentType: contentType ?? 'application/octet-stream',
        metadata: {
          firebaseStorageDownloadTokens: downloadToken,
        },
      },
    });

    return this.buildDownloadUrl(bucket.name, normalizedPath, downloadToken);
  }

  async deleteFileByUrl(fileUrl: string): Promise<void> {
    const path = this.getStoragePathFromUrl(fileUrl);
    await this.deleteFileByPath(path);
  }

  async deleteFileByPath(path: string): Promise<void> {
    const normalizedPath = path.replace(/^\/+/, '');
    const bucket = this.firebase.getBucket();
    await bucket.file(normalizedPath).delete({ ignoreNotFound: true });
  }

  getStoragePathFromUrl(fileUrl: string): string {
    const url = new URL(fileUrl);

    if (url.hostname.includes('firebasestorage.googleapis.com')) {
      const match = url.pathname.match(/\/o\/(.+)$/);
      if (!match?.[1]) {
        throw new Error('Path not found in Firebase Storage URL.');
      }
      return decodeURIComponent(match[1]);
    }

    if (url.hostname.includes('storage.googleapis.com')) {
      const parts = url.pathname.split('/').filter(Boolean);
      const bucketIndex = parts.findIndex(
        (part) =>
          part.includes('.appspot.com') || part.includes('firebasestorage.app'),
      );

      if (bucketIndex >= 0 && parts[bucketIndex + 1]) {
        return parts.slice(bucketIndex + 1).join('/');
      }
    }

    throw new Error('Unrecognized Firebase Storage URL format.');
  }

  private buildDownloadUrl(
    bucketName: string,
    path: string,
    token: string,
  ): string {
    const encodedPath = encodeURIComponent(path);
    return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodedPath}?alt=media&token=${token}`;
  }
}
