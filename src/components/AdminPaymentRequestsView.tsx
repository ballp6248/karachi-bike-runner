import React, { useState } from 'react';
import { Check, Clock, Eye, Gem, RefreshCw, X } from 'lucide-react';
import {
  DiamondPaymentRequestRecord,
  approveAdminPaymentRequest,
  rejectAdminPaymentRequest,
} from '../game/diamondShop';
import { AdminGiftResult } from '../game/adminReset';
import { sound } from '../game/sound';

interface AdminPaymentRequestsViewProps {
  requests: DiamondPaymentRequestRecord[];
  loading: boolean;
  loadError: string | null;
  onRefresh: () => void;
  onLocalStatusChange: (requestId: string, status: 'approved' | 'rejected') => void;
  onApproved?: (result: AdminGiftResult) => void;
  onBack: () => void;
}

function formatDateTime(ms: number): string {
  try {
    return new Date(ms).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatPackSummary(req: DiamondPaymentRequestRecord): string {
  if (req.giftDiamonds > 0) {
    return `${req.baseDiamonds}+${req.giftDiamonds} Diamond = ${req.priceRs} Rs`;
  }
  return `${req.totalDiamonds} Diamond = ${req.priceRs} Rs`;
}

function formatStatusLabel(status: DiamondPaymentRequestRecord['status']): string {
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  return 'Pending';
}

export const AdminPaymentRequestsView: React.FC<AdminPaymentRequestsViewProps> = ({
  requests,
  loading,
  loadError,
  onRefresh,
  onLocalStatusChange,
  onApproved,
  onBack,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  const handleApprove = async (req: DiamondPaymentRequestRecord) => {
    sound.playTap();
    setBusyId(req.requestId);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await approveAdminPaymentRequest(req);
      onLocalStatusChange(req.requestId, 'approved');
      setStatusMsg(
        `Approved! Sent +${res.addedDiamonds.toLocaleString()} 💎 to ${res.targetName} (Balance: ${res.newDiamonds.toLocaleString()} 💎)`
      );
      onApproved?.(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to approve request.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (req: DiamondPaymentRequestRecord) => {
    sound.playTap();
    setBusyId(req.requestId);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await rejectAdminPaymentRequest(req.requestId);
      onLocalStatusChange(req.requestId, 'rejected');
      setStatusMsg(`Rejected payment request from ${req.playerName}. No Diamonds were given.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reject request.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const activeError = errorMsg || loadError;

  return (
    <div className="space-y-3 py-1">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-base text-emerald-700 leading-tight">
            Payment Requests
          </h3>
          <p className="text-[11px] text-slate-500">
            {pendingCount} Pending · {requests.length} Total (Newest on top)
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            sound.playTap();
            setErrorMsg(null);
            onRefresh();
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {activeError && (
        <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 break-words">
          {activeError}
        </p>
      )}

      {statusMsg && (
        <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 break-words">
          {statusMsg}
        </p>
      )}

      <div className="max-h-[48dvh] overflow-y-auto space-y-2.5 pr-0.5">
        {loading && requests.length === 0 ? (
          <div className="py-8 text-center text-xs font-bold text-slate-500">
            Loading payment requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="py-8 text-center text-xs font-bold text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
            No Diamond Shop payment requests yet.
          </div>
        ) : (
          requests.map((req) => {
            const isBusy = busyId === req.requestId;
            const fullDiamonds = Math.max(req.totalDiamonds, req.baseDiamonds + req.giftDiamonds);
            return (
              <div
                key={req.requestId}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2 text-left"
              >
                {/* Player Name / UID + Status */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-xs text-slate-900 truncate">
                      {req.playerName}
                    </div>
                    <div className="text-[11px] font-mono font-bold text-sky-700 truncate">
                      UID: {req.playerUidCode || req.uid}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black ${
                      req.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                        : req.status === 'rejected'
                          ? 'bg-rose-100 text-rose-700 border border-rose-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                  >
                    Status: {formatStatusLabel(req.status)}
                  </span>
                </div>

                {/* Diamond Pack Bought */}
                <div className="flex items-center justify-between gap-2 text-[11.5px] bg-white rounded-lg px-2.5 py-1.5 border border-slate-200">
                  <span className="font-extrabold text-indigo-700 inline-flex items-center gap-1 min-w-0">
                    <Gem className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{formatPackSummary(req)}</span>
                  </span>
                  {req.giftDiamonds > 0 && (
                    <span className="shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums">
                      {fullDiamonds} Total
                    </span>
                  )}
                </div>

                {/* Transaction ID + Date & Time */}
                <div className="space-y-1 text-[11px] text-slate-700">
                  <div className="break-all">
                    <span className="font-bold text-slate-500">Transaction ID:</span>{' '}
                    <span className="font-mono font-bold text-slate-900">{req.transactionId}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10.5px] text-slate-500 font-semibold">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{formatDateTime(req.createdAtMs)}</span>
                  </div>
                </div>

                {/* Uploaded Screenshot with explicit View button */}
                {req.screenshotDataUrl ? (
                  <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-white border border-slate-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={req.screenshotDataUrl}
                        alt="Payment screenshot"
                        className="w-10 h-10 rounded object-cover shrink-0 border border-slate-200"
                      />
                      <span className="text-[11px] font-bold text-slate-700 truncate">
                        {req.screenshotName || 'Payment Screenshot'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setZoomImageUrl(req.screenshotDataUrl);
                      }}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-black text-[11px] cursor-pointer transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                  </div>
                ) : (
                  <div className="text-[10.5px] text-slate-400 italic px-1">
                    No screenshot uploaded
                  </div>
                )}

                {/* APPROVE / REJECT buttons */}
                {req.status === 'pending' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApprove(req)}
                      className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] uppercase tracking-wide cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1 shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Approving...' : `APPROVE (+${fullDiamonds} 💎)`}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleReject(req)}
                      className="py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] uppercase tracking-wide cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1 shadow-xs"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>REJECT</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
      >
        Back to Admin Panel
      </button>

      {/* Fullscreen Receipt Screenshot Lightbox */}
      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/88 backdrop-blur-sm"
          onClick={() => setZoomImageUrl(null)}
        >
          <div
            className="relative max-w-md w-full rounded-2xl bg-slate-900 border border-white/20 p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomImageUrl(null)}
              aria-label="Close Screenshot"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomImageUrl}
              alt="Payment receipt full view"
              className="w-full max-h-[80dvh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
