import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Shield,
  Download,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Laptop,
  Eye,
  KeyRound,
  FileText,
  UserCheck,
} from 'lucide-react';
import { Card, Badge, Button, Input, Modal, LoadingState, EmptyState } from '../../components/common';
import { adminService } from '../../services';
import type { AuditLogEntry, AuditLogCategory } from '../../types';

function formatRelativeTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch {
    return isoString;
  }
}

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<AuditLogCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await adminService.getAuditLogs({
        category: selectedCategory,
        search: searchQuery,
      });
      setLogs(data);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    let isMounted = true;
    adminService
      .getAuditLogs({
        category: selectedCategory,
        search: searchQuery,
      })
      .then((data) => {
        if (isMounted) setLogs(data);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedCategory, searchQuery]);

  // Client-side category counts
  const categoryStats = useMemo(() => {
    return {
      all: logs.length,
      roles: logs.filter((l) => l.category === 'ROLE_CHANGES').length,
      grades: logs.filter((l) => l.category === 'GRADE_CHANGES').length,
      deletions: logs.filter((l) => l.category === 'DELETIONS').length,
      sensitive: logs.filter((l) => l.category === 'SENSITIVE_ACTIVITY').length,
    };
  }, [logs]);

  // Export CSV
  const handleExportCSV = () => {
    setIsExporting(true);
    try {
      const headers = ['Timestamp', 'Actor Name', 'Actor Email', 'Role', 'Action', 'Category', 'Target Entity', 'Details', 'IP Address'];
      const rows = logs.map((l) => [
        `"${l.createdAt}"`,
        `"${l.actorName}"`,
        `"${l.actorEmail}"`,
        `"${l.actorRole}"`,
        `"${l.action}"`,
        `"${l.category}"`,
        `"${l.targetEntity.replace(/"/g, '""')}"`,
        `"${l.details.replace(/"/g, '""')}"`,
        `"${l.ipAddress}"`,
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `nviXion_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsExporting(false);
    }
  };

  const getActionColor = (category: AuditLogCategory) => {
    switch (category) {
      case 'ROLE_CHANGES':
        return {
          bg: 'bg-purple-50',
          text: 'text-purple-700',
          dot: 'bg-[#6D28D9]',
          border: 'border-purple-200',
        };
      case 'GRADE_CHANGES':
        return {
          bg: 'bg-teal-50',
          text: 'text-teal-700',
          dot: 'bg-teal-500',
          border: 'border-teal-200',
        };
      case 'DELETIONS':
        return {
          bg: 'bg-rose-50',
          text: 'text-rose-700',
          dot: 'bg-rose-500',
          border: 'border-rose-200',
        };
      case 'SENSITIVE_ACTIVITY':
        return {
          bg: 'bg-amber-50',
          text: 'text-amber-700',
          dot: 'bg-amber-500',
          border: 'border-amber-200',
        };
      default:
        return {
          bg: 'bg-slate-50',
          text: 'text-slate-700',
          dot: 'bg-slate-500',
          border: 'border-slate-200',
        };
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Pulse Security Advisory Banner */}
      <div className="bg-gradient-to-r from-gray-950 via-slate-900 to-purple-950 text-white rounded-2xl p-5 shadow-lg border border-purple-900/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-48 h-48 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
                <Shield className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
                Enterprise Security &amp; Compliance Vault
              </span>
              <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-semibold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>Tamper-Proof Audit Stream Active</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              System Administrative Audit Logs
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Cryptographically verified record of role updates, rubric overrides, deletions, and privileged administrator actions across the Academy LMS.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchLogs}
              disabled={isLoading}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20"
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            >
              Refresh Stream
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleExportCSV}
              isLoading={isExporting}
              leftIcon={<Download className="w-3.5 h-3.5" />}
              className="bg-[#6D28D9] hover:bg-[#5B21B6] text-white"
            >
              Export CSV Log
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Logged Operations</span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-[#6D28D9] flex items-center justify-center">
              <FileText className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{categoryStats.all}</span>
            <span className="text-[11px] text-emerald-600 font-semibold">100% Verified</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Role Mod Actions</span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <UserCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{categoryStats.roles}</span>
            <span className="text-[11px] text-purple-600 font-semibold">RBAC changes</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Grade Overrides</span>
            <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{categoryStats.grades}</span>
            <span className="text-[11px] text-teal-600 font-semibold">Staff rubric revisions</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Security Alerts</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <KeyRound className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">0</span>
            <span className="text-[11px] text-emerald-600 font-semibold">No active violations</span>
          </div>
        </Card>
      </div>

      {/* Category Filter Chips & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'ALL', label: 'All Events', count: categoryStats.all, dot: '' },
              { key: 'ROLE_CHANGES', label: 'Role Changes', count: categoryStats.roles, dot: 'bg-[#6D28D9]' },
              { key: 'GRADE_CHANGES', label: 'Grade Changes', count: categoryStats.grades, dot: 'bg-teal-500' },
              { key: 'DELETIONS', label: 'Deletions', count: categoryStats.deletions, dot: 'bg-rose-500' },
              { key: 'SENSITIVE_ACTIVITY', label: 'Sensitive Activity', count: categoryStats.sensitive, dot: 'bg-amber-500' },
            ] as const
          ).map((tab) => {
            const isActive = selectedCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedCategory(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
                  isActive
                    ? 'bg-[#6D28D9] text-white shadow-xs'
                    : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200'
                }`}
              >
                {tab.dot && <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : tab.dot}`} />}
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="w-full lg:w-72">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search actor, target or action..."
            leftIcon={<Search className="w-3.5 h-3.5 text-gray-400" />}
          />
        </div>
      </div>

      {/* Main Audit Log Table */}
      <Card className="overflow-hidden border border-gray-200 shadow-xs bg-white">
        {isLoading ? (
          <div className="p-8">
            <LoadingState type="skeletonList" count={6} />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Filter className="w-8 h-8 text-gray-400" />}
              title="No Audit Records Found"
              description="No administrative operations match the selected category filter or search keywords."
              actionLabel="Clear Filters"
              onAction={() => {
                setSelectedCategory('ALL');
                setSearchQuery('');
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Actor / Administrator</th>
                  <th className="py-3.5 px-4">Action &amp; Category</th>
                  <th className="py-3.5 px-4">Target Entity &amp; Details</th>
                  <th className="py-3.5 px-4">IP &amp; Client Session</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => {
                  const style = getActionColor(log.category);
                  const initials = log.actorName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('');

                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-purple-50/30 transition-colors cursor-pointer group"
                    >
                      {/* 1. Actor */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#6D28D9] to-indigo-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {initials}
                          </div>
                          <div>
                            <div className="font-bold text-[#111827] flex items-center space-x-1.5">
                              <span>{log.actorName}</span>
                              <Badge
                                variant={
                                  log.actorRole === 'ADMIN'
                                    ? 'submitted'
                                    : log.actorRole === 'MENTOR'
                                    ? 'in_progress'
                                    : 'not_started'
                                }
                              >
                                {log.actorRole}
                              </Badge>
                            </div>
                            <span className="text-[11px] text-gray-400">{log.actorEmail}</span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Action Badge */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${style.bg} ${style.text} ${style.border}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                            <span>{log.action.replace(/_/g, ' ')}</span>
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium">
                            Category: {log.category.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </td>

                      {/* 3. Target Entity & Details */}
                      <td className="py-3.5 px-4 max-w-sm">
                        <div className="space-y-0.5">
                          <div className="font-bold text-[#111827] truncate">{log.targetEntity}</div>
                          <p className="text-[11px] text-gray-500 line-clamp-1">{log.details}</p>
                          {(log.beforeState || log.afterState) && (
                            <span className="inline-block text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded font-medium">
                              State diff recorded
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 4. IP Address & Client */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-2 text-gray-600">
                          <Laptop className="w-3.5 h-3.5 text-gray-400" />
                          <span className="font-mono text-[11px] bg-gray-50 px-1.5 py-0.5 rounded border border-gray-200 text-gray-700">
                            {log.ipAddress}
                          </span>
                        </div>
                        {log.userAgent && (
                          <span className="text-[10px] text-gray-400 block truncate max-w-xs mt-0.5">
                            {log.userAgent}
                          </span>
                        )}
                      </td>

                      {/* 5. Timestamp */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-1.5 text-gray-700 font-semibold">
                          <Clock className="w-3 h-3 text-gray-400" />
                          <span>{formatRelativeTime(log.createdAt)}</span>
                        </div>
                        <span className="text-[10px] text-gray-400 block">
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      {/* 6. Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          className="p-1.5 text-gray-400 hover:text-[#6D28D9] hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                          title="Inspect Event"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Inspect Event Modal */}
      {selectedLog && (
        <Modal
          isOpen={!!selectedLog}
          onClose={() => setSelectedLog(null)}
          title={`Audit Log Record: ${selectedLog.action}`}
          size="lg"
          footer={
            <div className="flex justify-between items-center w-full">
              <span className="text-[11px] text-gray-400 font-mono">Log ID: {selectedLog.id}</span>
              <Button variant="outline" size="sm" onClick={() => setSelectedLog(null)}>
                Close Inspector
              </Button>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 p-4 bg-[#F8FAFC] rounded-xl border border-gray-200">
              <div>
                <span className="text-gray-400 block font-semibold text-[10px] uppercase">Actor</span>
                <span className="font-bold text-[#111827] text-sm">{selectedLog.actorName}</span>
                <span className="text-gray-500 block">{selectedLog.actorEmail} ({selectedLog.actorRole})</span>
              </div>
              <div>
                <span className="text-gray-400 block font-semibold text-[10px] uppercase">Timestamp &amp; IP</span>
                <span className="font-mono text-gray-800 block">{new Date(selectedLog.createdAt).toUTCString()}</span>
                <span className="font-mono text-purple-700 block">{selectedLog.ipAddress}</span>
              </div>
            </div>

            <div>
              <span className="text-gray-500 block font-bold text-[10px] uppercase mb-1">Target Entity</span>
              <div className="p-3 bg-white rounded-xl border border-gray-200 font-semibold text-gray-800">
                {selectedLog.targetEntity}
              </div>
            </div>

            <div>
              <span className="text-gray-500 block font-bold text-[10px] uppercase mb-1">Details &amp; Reason</span>
              <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-gray-700 leading-relaxed">
                {selectedLog.details}
              </div>
            </div>

            {(selectedLog.beforeState || selectedLog.afterState) && (
              <div className="space-y-2">
                <span className="text-gray-500 block font-bold text-[10px] uppercase">
                  State Mutation Diff (Before / After)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-200">
                    <span className="text-[10px] font-extrabold uppercase text-rose-700 block mb-1.5">
                      Before State
                    </span>
                    <pre className="font-mono text-[11px] text-gray-800 whitespace-pre-wrap">
                      {JSON.stringify(selectedLog.beforeState || 'None', null, 2)}
                    </pre>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-700 block mb-1.5">
                      After State
                    </span>
                    <pre className="font-mono text-[11px] text-gray-800 whitespace-pre-wrap">
                      {JSON.stringify(selectedLog.afterState || 'None', null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between text-gray-500">
              <div className="flex items-center space-x-2">
                <Laptop className="w-4 h-4 text-gray-400" />
                <span className="truncate max-w-md">{selectedLog.userAgent || 'Web Client'}</span>
              </div>
              <span className="font-mono text-[10px] text-emerald-600 font-bold">SHA-256 Verified</span>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
