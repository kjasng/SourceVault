"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { 
  ChevronLeft, 
  ChevronRight, 
  Upload, 
  Files, 
  Share2, 
  Settings, 
  HardDrive,
  Shield,
  Home
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import bytes from 'bytes';

interface SidebarProps {
  storageUsed: number;
  storageLimit: number;
}

export default function Sidebar({ storageUsed, storageLimit }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  
  const storagePercentage = (storageUsed / storageLimit) * 100;
  const storageColor = storagePercentage > 90 ? 'destructive' : storagePercentage > 70 ? 'warning' : 'primary';

  const navigation = [
    { name: 'Dashboard', href: '/file-upload', icon: Home },
    { name: 'My Files', href: '/file-upload', icon: Files },
    { name: 'Upload', href: '/file-upload#upload', icon: Upload },
    { name: 'Shared', href: '/file-upload/shared', icon: Share2 },
    { name: 'Settings', href: '/file-upload/settings', icon: Settings },
  ];

  return (
    <div
      className={cn(
        "h-screen bg-card border-r border-border flex flex-col transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <span className="font-bold text-lg">SourceVault</span>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className={cn(collapsed && "mx-auto")}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2">
        <ul className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
                    "hover:bg-accent hover:text-accent-foreground",
                    isActive && "bg-primary/10 text-primary",
                    collapsed && "justify-center"
                  )}
                  title={collapsed ? item.name : undefined}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  {!collapsed && <span>{item.name}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Storage Progress */}
      <div className="p-4 border-t border-border">
        <div className={cn("space-y-2", collapsed && "px-0")}>
          {!collapsed && (
            <>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1">
                  <HardDrive className="h-4 w-4" />
                  <span>Storage</span>
                </div>
                <span className="text-muted-foreground">
                  {Math.round(storagePercentage)}%
                </span>
              </div>
              <Progress value={storagePercentage} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {bytes(storageUsed)} of {bytes(storageLimit)} used
              </p>
            </>
          )}
          {collapsed && (
            <div className="flex flex-col items-center gap-1">
              <HardDrive className="h-5 w-5" />
              <div className="w-full px-2">
                <Progress value={storagePercentage} className="h-1" />
              </div>
              <span className="text-xs">{Math.round(storagePercentage)}%</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}