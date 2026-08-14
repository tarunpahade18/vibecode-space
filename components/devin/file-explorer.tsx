"use client";

import { useState, useCallback } from "react";
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
  FileCode,
  FileJson,
  FileText,
  FileImage,
} from "lucide-react";

interface FileNode {
  path: string;
  name: string;
  type: "file" | "directory";
  size?: number;
  children?: FileNode[];
}

interface FileExplorerProps {
  files: Array<{ path: string; type: string; size?: number }>;
  onFileSelect?: (path: string) => void;
  selectedFile?: string;
}

function buildFileTree(
  files: Array<{ path: string; type: string; size?: number }>,
): FileNode[] {
  const root: FileNode[] = [];

  for (const file of files) {
    const parts = file.path.split("/");
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;

      const existing = current.find((n) => n.name === part);

      if (existing) {
        if (isLast) {
          existing.size = file.size;
          existing.type = file.type === "blob" ? "file" : "directory";
        } else {
          if (!existing.children) existing.children = [];
          current = existing.children;
        }
      } else {
        const newNode: FileNode = {
          path: parts.slice(0, i + 1).join("/"),
          name: part,
          type: isLast ? (file.type === "blob" ? "file" : "directory") : "directory",
          size: isLast ? file.size : undefined,
          children: isLast ? undefined : [],
        };
        current.push(newNode);
        if (!isLast) {
          current = newNode.children!;
        }
      }
    }
  }

  return root;
}

function getFileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "ts":
    case "tsx":
    case "js":
    case "jsx":
      return <FileCode className="h-4 w-4 text-blue-400" />;
    case "json":
      return <FileJson className="h-4 w-4 text-yellow-400" />;
    case "md":
    case "txt":
      return <FileText className="h-4 w-4 text-gray-400" />;
    case "png":
    case "jpg":
    case "svg":
    case "gif":
      return <FileImage className="h-4 w-4 text-purple-400" />;
    default:
      return <File className="h-4 w-4 text-gray-400" />;
  }
}

function FileNodeItem({
  node,
  depth,
  selectedFile,
  onFileSelect,
}: {
  node: FileNode;
  depth: number;
  selectedFile?: string;
  onFileSelect?: (path: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(depth < 2);

  const isDir = node.type === "directory";
  const isSelected = selectedFile === node.path;

  const handleClick = useCallback(() => {
    if (isDir) {
      setIsExpanded(!isExpanded);
    } else {
      onFileSelect?.(node.path);
    }
  }, [isDir, isExpanded, node.path, onFileSelect]);

  // Skip node_modules, .git, etc.
  if (
    node.name === "node_modules" ||
    node.name === ".git" ||
    node.name === ".next" ||
    node.name === "dist"
  ) {
    return null;
  }

  return (
    <div>
      <div
        onClick={handleClick}
        className={`flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-sm hover:bg-gray-700 ${
          isSelected ? "bg-gray-700 text-white" : "text-gray-300"
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {isDir ? (
          <>
            {isExpanded ? (
              <ChevronDown className="h-3 w-3 shrink-0 text-gray-500" />
            ) : (
              <ChevronRight className="h-3 w-3 shrink-0 text-gray-500" />
            )}
            {isExpanded ? (
              <FolderOpen className="h-4 w-4 shrink-0 text-yellow-500" />
            ) : (
              <Folder className="h-4 w-4 shrink-0 text-yellow-500" />
            )}
          </>
        ) : (
          <>
            <span className="w-3" />
            {getFileIcon(node.name)}
          </>
        )}
        <span className="truncate">{node.name}</span>
      </div>
      {isDir && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileNodeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedFile={selectedFile}
              onFileSelect={onFileSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FileExplorer({
  files,
  onFileSelect,
  selectedFile,
}: FileExplorerProps) {
  const tree = buildFileTree(files);

  return (
    <div className="h-full overflow-auto bg-[#1e1e2e] p-1">
      <div className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
        Files
      </div>
      {tree.map((node) => (
        <FileNodeItem
          key={node.path}
          node={node}
          depth={0}
          selectedFile={selectedFile}
          onFileSelect={onFileSelect}
        />
      ))}
    </div>
  );
}
