"use client";

import { useState, useCallback, useEffect } from "react";
import {
  GitBranch,
  GitCommit,
  GitPullRequest,
  Plus,
  RefreshCw,
  Check,
} from "lucide-react";

interface GitPanelProps {
  sessionId: string;
  currentBranch: string;
  onRefresh?: () => void;
}

export default function GitPanel({
  sessionId,
  currentBranch,
  onRefresh,
}: GitPanelProps) {
  const [branches, setBranches] = useState<string[]>([]);
  const [status, setStatus] = useState<string>("");
  const [diff, setDiff] = useState<string>("");
  const [commitMessage, setCommitMessage] = useState("");
  const [isCommitting, setIsCommitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"status" | "diff" | "branches">(
    "status",
  );

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/container/exec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, command: "git status --short" }),
      });
      const data = await res.json();
      setStatus(data.stdout || "No changes");
    } catch {}
  }, [sessionId]);

  const fetchDiff = useCallback(async () => {
    try {
      const res = await fetch("/api/container/exec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, command: "git diff" }),
      });
      const data = await res.json();
      setDiff(data.stdout || "No diff");
    } catch {}
  }, [sessionId]);

  const fetchBranches = useCallback(async () => {
    try {
      const res = await fetch("/api/container/exec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          command: "git branch --list | sed 's/^[* ]*//'",
        }),
      });
      const data = await res.json();
      setBranches(data.stdout.split("\n").filter((b: string) => b.trim()));
    } catch {}
  }, [sessionId]);

  const handleCommit = useCallback(async () => {
    if (!commitMessage.trim()) return;
    setIsCommitting(true);

    try {
      await fetch("/api/container/exec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          command: `git add -A && git commit -m "${commitMessage}"`,
        }),
      });
      setCommitMessage("");
      fetchStatus();
      onRefresh?.();
    } finally {
      setIsCommitting(false);
    }
  }, [sessionId, commitMessage, fetchStatus, onRefresh]);

  useEffect(() => {
    fetchStatus();
    fetchBranches();
  }, [fetchStatus, fetchBranches]);

  return (
    <div className="flex h-full flex-col bg-[#1e1e2e]">
      <div className="flex border-b border-gray-700">
        {(["status", "diff", "branches"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              if (tab === "diff") fetchDiff();
              if (tab === "branches") fetchBranches();
            }}
            className={`flex-1 px-3 py-2 text-xs font-medium capitalize transition-colors ${
              activeTab === tab
                ? "border-b-2 border-blue-500 text-white"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-3">
        {activeTab === "status" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <GitBranch className="h-3 w-3" />
              <span>{currentBranch}</span>
              <button onClick={fetchStatus} className="ml-auto">
                <RefreshCw className="h-3 w-3" />
              </button>
            </div>
            <pre className="whitespace-pre-wrap text-xs text-gray-300">
              {status}
            </pre>
          </div>
        )}

        {activeTab === "diff" && (
          <pre className="whitespace-pre-wrap text-xs text-gray-300">
            {diff}
          </pre>
        )}

        {activeTab === "branches" && (
          <div className="space-y-1">
            {branches.map((branch) => (
              <div
                key={branch}
                className={`flex items-center gap-2 rounded px-2 py-1 text-sm ${
                  branch === currentBranch
                    ? "bg-blue-900/30 text-blue-300"
                    : "text-gray-300"
                }`}
              >
                {branch === currentBranch && <Check className="h-3 w-3" />}
                <span>{branch}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-gray-700 p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            placeholder="Commit message..."
            className="flex-1 rounded border border-gray-600 bg-gray-800 px-2 py-1 text-xs text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCommit();
            }}
          />
          <button
            onClick={handleCommit}
            disabled={isCommitting || !commitMessage.trim()}
            className="flex items-center gap-1 rounded bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700 disabled:opacity-50"
          >
            <GitCommit className="h-3 w-3" />
            {isCommitting ? "..." : "Commit"}
          </button>
        </div>
      </div>
    </div>
  );
}
