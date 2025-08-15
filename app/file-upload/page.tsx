"use client";

import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import FileUploadUser from "@/components/FileUploadUser";
import FileListUser from "@/components/FileListUser";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  Grid3X3, 
  List, 
  Filter,
  Upload as UploadIcon,
  Shield
} from "lucide-react";

// Mock user data - in production, this would come from authentication
const MOCK_USER = {
  id: "demo-user-1",
  email: "demo@sourcevault.app",
  name: "Demo User",
  storageUsed: 1073741824, // 1GB in bytes
  storageLimit: 5368709120, // 5GB in bytes
};

export default function FileUploadPage() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [fileRefreshTrigger, setFileRefreshTrigger] = useState(0);
  const [storageUsed, setStorageUsed] = useState(MOCK_USER.storageUsed);
  const [showUpload, setShowUpload] = useState(true);

  // Calculate if user can upload based on storage limit
  const canUpload = storageUsed < MOCK_USER.storageLimit;
  const remainingStorage = MOCK_USER.storageLimit - storageUsed;

  const handleFileUploadComplete = (file: any) => {
    // Update storage used when file is uploaded
    if (file && file.size) {
      setStorageUsed(prev => prev + parseInt(file.size));
    }
    setFileRefreshTrigger(prev => prev + 1);
  };

  // Fetch actual storage usage from API
  useEffect(() => {
    fetchStorageStats();
  }, [fileRefreshTrigger]);

  const fetchStorageStats = async () => {
    try {
      const response = await fetch(`/api/storage/stats?userId=${MOCK_USER.id}`);
      if (response.ok) {
        const data = await response.json();
        setStorageUsed(data.storageUsed);
      }
    } catch (error) {
      console.error("Error fetching storage stats:", error);
    }
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <Sidebar 
        storageUsed={storageUsed} 
        storageLimit={MOCK_USER.storageLimit} 
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="border-b border-border bg-card">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4 flex-1">
              <h1 className="text-2xl font-bold">File Storage</h1>
              <div className="flex-1 max-w-xl">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search files..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
              >
                {viewMode === "grid" ? <List className="h-4 w-4" /> : <Grid3X3 className="h-4 w-4" />}
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Welcome Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Welcome to SourceVault
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Your files are encrypted with AES-256 before upload and stored on the decentralized IPFS network.
                  You have {Math.round(remainingStorage / 1024 / 1024 / 1024 * 100) / 100}GB of free storage remaining.
                </p>
              </CardContent>
            </Card>

            {/* Upload Section */}
            {showUpload && canUpload && (
              <div id="upload" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <UploadIcon className="h-5 w-5" />
                    Upload Files
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowUpload(false)}
                  >
                    Hide
                  </Button>
                </div>
                <FileUploadUser 
                  userId={MOCK_USER.id}
                  onUploadComplete={handleFileUploadComplete}
                  remainingStorage={remainingStorage}
                />
              </div>
            )}

            {/* Storage Warning */}
            {!canUpload && (
              <Card className="border-destructive">
                <CardContent className="p-4">
                  <p className="text-destructive font-medium">
                    Storage limit reached! Delete some files to upload new ones.
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Files Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">My Files</h2>
                <div className="flex items-center gap-2">
                  {!showUpload && canUpload && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowUpload(true)}
                    >
                      <UploadIcon className="h-4 w-4 mr-2" />
                      Show Upload
                    </Button>
                  )}
                  <Button variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    Filter
                  </Button>
                </div>
              </div>
              
              <FileListUser 
                userId={MOCK_USER.id}
                refreshTrigger={fileRefreshTrigger}
                onFileDeleted={(fileSize) => setStorageUsed(prev => prev - fileSize)}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}