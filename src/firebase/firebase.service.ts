import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { applicationDefault, cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private bucketName = '';

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    if (getApps().length > 0) {
      this.bucketName = this.resolveBucketName();
      return;
    }

    const storageBucket = this.resolveBucketName();
    const serviceAccountPath = this.config.get<string>(
      'firebase.credentialsPath',
      '',
    );
    const googleCredentials = process.env.GOOGLE_APPLICATION_CREDENTIALS;

    if (googleCredentials) {
      const credentialsPath = resolve(process.cwd(), googleCredentials);

      const serviceAccount = JSON.parse(
        readFileSync(credentialsPath, 'utf8'),
      ) as ServiceAccount;

      initializeApp({
        credential: cert(serviceAccount),
        storageBucket,
      });
      this.logger.log('Firebase Admin initialized with service account file');
    } else if (serviceAccountPath) {
      const absolutePath = resolve(process.cwd(), serviceAccountPath);

      if (!existsSync(absolutePath)) {
        throw new Error(
          `Firebase credentials file not found: ${absolutePath}`,
        );
      }

      const serviceAccount = JSON.parse(
        readFileSync(absolutePath, 'utf8'),
      ) as ServiceAccount;

      initializeApp({
        credential: cert(serviceAccount),
        storageBucket,
      });
      this.logger.log('Firebase Admin initialized with service account file');
    } else {
      initializeApp({
        credential: applicationDefault(),
        storageBucket,
      });
      this.logger.log(
        'Firebase Admin initialized with Application Default Credentials',
      );
    }

    this.bucketName = storageBucket;
  }

  getBucket() {
    return getStorage().bucket(this.bucketName);
  }

  private resolveBucketName(): string {
    const configured = this.config.get<string>('firebase.storageBucket', '');

    if (configured) {
      return configured;
    }

    return `${this.config.get<string>('firebase.projectId', '')}.firebasestorage.app`;
  }
}
