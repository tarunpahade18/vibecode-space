"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/header";

type Project = {
  id: string;
  name: string;
  description: string | null;
  framework: string;
  createdAt: string;
  envVars: Array<{
    id: string;
    key: string;
    value: string;
    description: string | null;
    isSecret: boolean;
  }>;
};

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch(`/api/projects/${projectId}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((data) => {
        setProject(data);
        setLoading(false);
      })
      .catch(() => router.push("/projects"));
  }, [projectId, router]);

  const handleAddEnvVar = async () => {
    if (!newKey.trim() || !newValue.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/env`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: newKey,
        value: newValue,
        description: newDesc || undefined,
        isSecret: true,
      }),
    });
    if (res.ok) {
      setNewKey("");
      setNewValue("");
      setNewDesc("");
      // Refetch project
      const updated = await fetch(`/api/projects/${projectId}`).then((r) =>
        r.json(),
      );
      setProject(updated);
    }
  };

  const handleDeleteEnvVar = async (key: string) => {
    if (!confirm(`Delete env var ${key}?`)) return;
    await fetch(`/api/projects/${projectId}/env?key=${encodeURIComponent(key)}`, {
      method: "DELETE",
    });
    const updated = await fetch(`/api/projects/${projectId}`).then((r) =>
      r.json(),
    );
    setProject(updated);
  };

  const toggleShowValue = (key: string) => {
    setShowValues((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20 text-gray-400">
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <Link
          href="/projects"
          className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Projects
        </Link>

        <div className="mt-4">
          <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
          {project.description && (
            <p className="mt-1 text-gray-500">{project.description}</p>
          )}
          <div className="mt-2 flex items-center gap-3 text-sm text-gray-400">
            <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600">
              {project.framework}
            </span>
            <span>Created {new Date(project.createdAt).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Env Variables Section */}
        <div className="mt-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Environment Variables</h2>
              <p className="mt-1 text-sm text-gray-500">
                Store API keys, database URLs, and other secrets for your project.
                The AI will use these when generating code.
              </p>
            </div>
          </div>

          {/* Add Env Var Form */}
          <div className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-gray-700">Add Variable</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_"))}
                placeholder="STRIPE_SECRET_KEY"
                className="rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
              <input
                type="password"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="sk_live_..."
                className="rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Description (optional)"
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
              <button
                onClick={handleAddEnvVar}
                disabled={!newKey.trim() || !newValue.trim()}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
              >
                Add
              </button>
            </div>
          </div>

          {/* Env Vars List */}
          {project.envVars.length === 0 ? (
            <div className="mt-4 rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
              <p className="text-gray-400">
                No environment variables yet. Add one above.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {project.envVars.map((envVar) => (
                <div
                  key={envVar.id}
                  className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-sm font-semibold text-gray-900">
                        {envVar.key}
                      </code>
                      {envVar.isSecret && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                          SECRET
                        </span>
                      )}
                    </div>
                    {envVar.description && (
                      <p className="mt-0.5 text-xs text-gray-400">
                        {envVar.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="rounded bg-gray-100 px-2 py-1 font-mono text-xs text-gray-600">
                      {showValues[envVar.key] ? envVar.value : "••••••••"}
                    </code>
                    <button
                      onClick={() => toggleShowValue(envVar.key)}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      title="Toggle visibility"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        {showValues[envVar.key] ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        )}
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDeleteEnvVar(envVar.key)}
                      className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500"
                      title="Delete"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="mt-10">
          <h2 className="text-xl font-bold text-gray-900">Quick Actions</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Link
              href={`/?projectId=${project.id}`}
              className="rounded-xl border border-gray-200 bg-white p-5 transition hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100">
                  <svg className="h-5 w-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Generate App</h3>
                  <p className="text-sm text-gray-500">Create a new app in this project</p>
                </div>
              </div>
            </Link>
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                  <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Database</h3>
                  <p className="text-sm text-gray-500">
                    {project.envVars.filter((v) => v.key.includes("DATABASE")).length > 0
                      ? "Database connected"
                      : "Add DATABASE_URL to connect"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
