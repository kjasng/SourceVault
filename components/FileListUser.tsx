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
  File,
  Share2,
  Copy,
  Check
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
  userId: string;
  refreshTrigger?: number;
  onFileDeleted?: (fileSize: number) => void;
}

export default function FileListUser({ userId, refreshTrigger, onFileDeleted }: FileListProps) {
  const [files, setFiles] = useState<FileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [copiedFileId, setCopiedFileId] = useState<string | null>(null);

  useEffect(() => {
    fetchFiles();
  }, [userId, refreshTrigger]);

  const fetchFiles = async () => {
    try {
      const response = await fetch(`/api/files/upload?userId=${userId}`);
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

  const handleDelete = async (fileId: string, fileSize: string) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setFiles(files.filter(f => f.id !== fileId));
        if (onFileDeleted) {
          onFileDeleted(parseInt(fileSize));
        }
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleShare = async (fileId: string) => {
    // Generate shareable link
    const shareUrl = `${window.location.origin}/shared/${fileId}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedFileId(fileId);
      setTimeout(() => setCopiedFileId(null), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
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
            <p className="text-sm mt-1">Upload your first file to get started</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {files.map((file) => (
        <Card key={file.id} className="hover:shadow-lg transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="text-primary">
                  {getFileIcon(file.mimeType)}
                </div>
                <Shield className="h-3 w-3 text-muted-foreground" />
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleShare(file.id)}
                  className="h-8 w-8"
                >
                  {copiedFileId === file.id ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDownload(file.id, file.originalName)}
                  disabled={downloadingFile === file.id}
                  className="h-8 w-8"
                >
                  {downloadingFile === file.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDelete(file.id, file.size)}
                  className="h-8 w-8 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div>
              <p className="font-medium text-sm truncate" title={file.originalName}>
                {file.originalName}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {bytes(parseInt(file.size))}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(file.createdAt).toLocaleDateString()}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}