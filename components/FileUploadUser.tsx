"use client";

import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { fileEncryption } from '@/lib/crypto/encryption';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Upload, Shield } from 'lucide-react';

interface FileUploadProps {
  userId: string;
  onUploadComplete?: (file: any) => void;
  remainingStorage: number;
}

export default function FileUploadUser({ userId, onUploadComplete, remainingStorage }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setError(null);
    setUploading(true);
    setUploadProgress(0);

    try {
      // Check remaining storage
      if (file.size > remainingStorage) {
        throw new Error(`File size exceeds available storage. You have ${Math.round(remainingStorage / 1024 / 1024)}MB remaining.`);
      }

      // Check file size (max 5GB per file)
      const MAX_SIZE = 5 * 1024 * 1024 * 1024;
      if (file.size > MAX_SIZE) {
        throw new Error('File size exceeds 5GB limit');
      }

      // Encrypt the file
      setUploadProgress(10);
      const encrypted = await fileEncryption.encryptFile(file);
      
      // Create a unique filename for the encrypted file
      const timestamp = Date.now();
      const encryptedFilename = `${timestamp}_${file.name}.enc`;

      // Prepare form data
      const formData = new FormData();
      formData.append('file', new Blob([encrypted.encryptedData]));
      formData.append('filename', encryptedFilename);
      formData.append('originalName', file.name);
      formData.append('mimeType', file.type || 'application/octet-stream');
      formData.append('encryptedKey', encrypted.encryptedKey);
      formData.append('iv', encrypted.iv);
      formData.append('userId', userId);
      formData.append('fileSize', file.size.toString());

      setUploadProgress(30);

      // Upload to server
      const response = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const result = await response.json();
      setUploadProgress(100);

      // Notify parent component
      if (onUploadComplete) {
        onUploadComplete(result.file);
      }

      // Reset after successful upload
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 1000);
    } catch (err) {
      console.error('Upload error:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload file');
      setUploading(false);
      setUploadProgress(0);
    }
  }, [userId, onUploadComplete, remainingStorage]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled: uploading,
  });

  return (
    <Card className="w-full">
      <div
        {...getRootProps()}
        className={`
          relative overflow-hidden rounded-lg border-2 border-dashed p-8 text-center cursor-pointer
          transition-all duration-200
          ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'}
          ${uploading ? 'pointer-events-none' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        {uploading ? (
          <div className="space-y-4">
            <Shield className="mx-auto h-12 w-12 text-primary animate-pulse" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Encrypting and uploading...
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Your file is being secured with AES-256 encryption
              </p>
            </div>
            <Progress value={uploadProgress} className="w-full" />
            <p className="text-xs text-muted-foreground">
              {uploadProgress}% complete
            </p>
          </div>
        ) : isDragActive ? (
          <div className="space-y-2">
            <Upload className="mx-auto h-12 w-12 text-primary animate-bounce" />
            <p className="text-primary font-medium">Drop your file here</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Upload className="h-8 w-8 text-primary" />
            </div>
            <div>
              <p className="text-foreground font-medium">
                Drop files here or click to browse
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Maximum file size: 5GB per file
              </p>
              <p className="text-xs text-muted-foreground">
                Available storage: {Math.round(remainingStorage / 1024 / 1024 / 1024 * 100) / 100}GB
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Shield className="h-3 w-3" />
              <span>Files are encrypted before upload</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}
    </Card>
  );
}