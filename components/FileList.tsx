"use client";

import React, { useState, useEffect } from 'react';
import { fileEncryption } from '@/lib/crypto/encryption';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileIcon, 
  Download, 
  Trash2, 
  Shield, 
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  File
} from 'lucide-react';
import bytes from 'bytes';

interface FileData {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: string;
  createdAt: string;
}

interface FileListProps {
  noteId: number;
  refreshTrigger?: number;
}

export default function FileList({ noteId, refreshTrigger }: FileListProps) {
  const [files, setFiles] = useState<FileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);

  useEffect(() => {
    fetchFiles();
  }, [noteId, refreshTrigger]);

  const fetchFiles = async () => {
    try {
      const response = await fetch(`/api/files/upload?noteId=${noteId}`);
      const data = await response.json();
      setFiles(data.files || []);
    } catch (error) {
      console.error('Error fetching files:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <FileImage className="h-5 w-5" />;
    if (mimeType.startsWith('video/')) return <FileVideo className="h-5 w-5" />;
    if (mimeType.startsWith('audio/')) return <FileAudio className="h-5 w-5" />;
    if (mimeType.includes('pdf')) return <FileText className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  const handleDownload = async (fileId: string, originalName: string) => {
    setDownloadingFile(fileId);
    try {
      const response = await fetch(`/api/files/${fileId}`);
      const data = await response.json();

      if (data.success) {
        // Convert base64 to ArrayBuffer
        const encryptedData = fileEncryption.base64ToArrayBuffer(data.file.data);
        
        // Decrypt the file
        const decrypted = await fileEncryption.decryptFile(
          encryptedData,
          data.file.encryptedKey,
          data.file.iv,
          data.file.originalName,
          data.file.mimeType
        );

        // Download the decrypted file
        fileEncryption.downloadDecryptedFile(decrypted);
      }
    } catch (error) {
      console.error('Download error:', error);
    } finally {
      setDownloadingFile(null);
    }
  };

  const handleDelete = async (fileId: string) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setFiles(files.filter(f => f.id !== fileId));
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  if (loading) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (files.length === 0) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            <FileIcon className="mx-auto h-12 w-12 mb-2" />
            <p>No files uploaded yet</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-medium">Encrypted Files</h3>
          </div>
          
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="text-primary">
                  {getFileIcon(file.mimeType)}
                </div>
                <div>
                  <p className="text-sm font-medium">{file.originalName}</p>
                  <p className="text-xs text-muted-foreground">
                    {bytes(parseInt(file.size))} • {new Date(file.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDownload(file.id, file.originalName)}
                  disabled={downloadingFile === file.id}
                >
                  {downloadingFile === file.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(file.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}