import React, { useState } from 'react';
import {
  Check,
  Copy,
  Flag,
  LogIn,
  Share2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  FriendListItem,
  IncomingRaceInvite,
  SyncRiderProfileInput,
  addFriendByInviteCode,
  respondToRaceInvite,
  sendFriendRaceInvite,
} from '../game/friends';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { sound } from '../game/sound';

interface FriendsModalProps {
  isFirebaseUser: boolean;
  myInviteCode: string;
  myRiderProfile: SyncRiderProfileInput | null;
  friends: FriendListItem[];
  friendsLoading: boolean;
  friendsError: string | null;
  incomingRaceInvites: IncomingRaceInvite[];
  onOpenLogin: () => void;
  onAcceptRaceInvite: (fromName: string) => void;
  onClose: () => void;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  isFirebaseUser,
  myInviteCode,
  myRiderProfile,
  friends,
  friendsLoading,
  friendsError,
  incomingRaceInvites,
  onOpenLogin,
  onAcceptRaceInvite,
  onClose,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [sentInviteUids, setSentInviteUids] = useState<Record<string, boolean>>({});
  const [sendingInviteUid, setSendingInviteUid] = useState<string | null>(null);
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null);

  const shareUrl =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const whatsappText = `🏍️ Race with me in Karachi Bike Runner!\nMy Invite Code: ${myInviteCode}\nOpen the Friends page, enter this code, and add me! 🏁${shareUrl ? `\n${shareUrl}` : ''}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleCopyCode = () => {
    sound.playTap();
    try {
      navigator.clipboard?.writeText(myInviteCode);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleAddFriendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseUser || !myRiderProfile) {
      sound.playDuck();
      setFeedback({ type: 'error', text: 'Please login with Google or Facebook first.' });
      return;
    }
    if (adding) return;

    sound.playTap();
    setAdding(true);
    setFeedback(null);

    try {
      const result = await addFriendByInviteCode(myRiderProfile, codeInput);
      if (result.ok) {
        sound.playPurchaseSuccess();
        setCodeInput('');
        setFeedback({ type: 'success', text: result.message });
      } else {
        sound.playDuck();
        setFeedback({ type: 'error', text: result.message });
      }
    } finally {
      setAdding(false);
    }
  };

  const handleSendRace = async (friend: FriendListItem) => {
    if (!myRiderProfile || sendingInviteUid) return;
    sound.playTap();
    setSendingInviteUid(friend.uid);
    setFeedback(null);
    try {
      const res = await sendFriendRaceInvite({
        fromUid: myRiderProfile.uid,
        fromName: myRiderProfile.name,
        fromBikeName: myRiderProfile.bikeName,
        toUid: friend.uid,
        toName: friend.name,
      });
      if (res.ok) {
        sound.playMissionComplete();
        setSentInviteUids((prev) => ({ ...prev, [friend.uid]: true }));
        setFeedback({ type: 'success', text: res.message });
      } else {
        sound.playDuck();
        setFeedback({ type: 'error', text: res.message });
      }
    } finally {
      setSendingInviteUid(null);
    }
  };

  const handleRespondInvite = async (
    invite: IncomingRaceInvite,
    decision: 'accepted' | 'declined'
  ) => {
    if (respondingInviteId) return;
    sound.playTap();
    setRespondingInviteId(invite.id);
    try {
      const ok = await respondToRaceInvite(invite.id, decision);
      if (ok && decision === 'accepted') {
        onAcceptRaceInvite(invite.fromName);
      }
    } finally {
      setRespondingInviteId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="friends-modal-title"
    >
      <div
        className="w-full max-w-md max-h-[90dvh] rounded-3xl bg-slate-900 border border-sky-400/40 shadow-2xl overflow-hidden text-white flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            <h2
              id="friends-modal-title"
              className="font-display font-black text-2xl uppercase tracking-wide"
            >
              Friends
            </h2>
            {isFirebaseUser && (
              <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-black">
                {friends.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Friends"
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
          {!isFirebaseUser ? (
            <div className="p-4 rounded-2xl bg-amber-950/35 border border-amber-400/45 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <LogIn className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="font-display font-black text-lg uppercase text-amber-200">
                  Firebase Login Required
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Login with Google or Facebook first to add real friends, share your invite code,
                  and save your Friends List to Firebase.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onOpenLogin();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 hover:brightness-105 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer shadow-md"
              >
                Login Now
              </button>
            </div>
          ) : (
            <>
              {/* 1. TOP: MY INVITE CODE + COPY + WHATSAPP SHARE */}
              <div className="p-3.5 rounded-2xl bg-sky-950/45 border border-sky-400/40 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                      My Invite Code
                    </div>
                    <div className="font-mono font-black text-base sm:text-lg text-white tracking-wider truncate">
                      {myInviteCode}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs inline-flex items-center gap-1 cursor-pointer active:scale-95 transition"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCode ? 'Copied!' : 'COPY'}</span>
                    </button>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => sound.playTap()}
                      className="px-3 py-2 rounded-xl bg-[#25D366] hover:brightness-110 text-slate-950 font-black text-xs inline-flex items-center gap-1 cursor-pointer active:scale-95 transition"
                    >
                      <Share2 className="w-3.5 h-3.5 stroke-[2.6]" />
                      <span>SHARE</span>
                    </a>
                  </div>
                </div>
                <p className="text-[10.5px] text-sky-200/80">
                  Copy your code or share it on WhatsApp with a friend!
                </p>
              </div>

              {/* 2. MIDDLE: ADD FRIEND BOX (ENTER CODE + ADD FRIEND BUTTON) */}
              <form
                onSubmit={handleAddFriendSubmit}
                className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-700/80 space-y-2"
              >
                <label
                  htmlFor="add-friend-code-input"
                  className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Friend</span>
                </label>

                <div className="flex items-center gap-2">
                  <input
                    id="add-friend-code-input"
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value.toUpperCase());
                      if (feedback) setFeedback(null);
                    }}
                    placeholder="KHI-HARI-609"
                    maxLength={20}
                    autoComplete="off"
                    spellCheck={false}
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none font-mono font-black text-xs sm:text-sm uppercase tracking-wider text-white placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={adding}
                    className="shrink-0 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 disabled:opacity-60 text-slate-950 font-black text-xs uppercase tracking-wide cursor-pointer active:scale-95 transition"
                  >
                    {adding ? 'Adding...' : 'ADD FRIEND'}
                  </button>
                </div>

                {feedback && (
                  <div
                    className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                      feedback.type === 'success'
                        ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-200'
                        : 'bg-rose-950/75 border-rose-500/55 text-rose-200'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}
              </form>

              {/* INCOMING RACE INVITES (IF ANY) */}
              {incomingRaceInvites.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10.5px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5" />
                    <span>Race Invites ({incomingRaceInvites.length})</span>
                  </div>
                  {incomingRaceInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-2.5 rounded-2xl bg-emerald-950/45 border border-emerald-400/55 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-black text-xs text-white truncate">
                          🏁 {inv.fromName} sent you a Race Invite!
                        </div>
                        <div className="text-[10.5px] text-emerald-200/85 truncate">
                          Bike: {inv.fromBikeName}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={respondingInviteId === inv.id}
                          onClick={() => handleRespondInvite(inv, 'accepted')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-[10.5px] uppercase cursor-pointer"
                        >
                          Race
                        </button>
                        <button
                          type="button"
                          disabled={respondingInviteId === inv.id}
                          onClick={() => handleRespondInvite(inv, 'declined')}
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10.5px] cursor-pointer"
                        >
                          Skip
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 3. BOTTOM: MY FRIENDS LIST (REAL FIREBASE FRIENDS ONLY) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-300">
                    My Friends List
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400">
                    {friends.filter((f) => f.isOnlineNow).length} Online
                  </span>
                </div>

                {friendsError && (
                  <div className="p-3 rounded-2xl bg-rose-950/60 border border-rose-500/50 text-xs font-bold text-rose-200 text-center">
                    {friendsError}
                  </div>
                )}

                {friendsLoading ? (
                  <div className="p-6 rounded-2xl bg-slate-950/60 border border-slate-800 text-center text-xs font-bold text-slate-400">
                    Loading friends...
                  </div>
                ) : friends.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-slate-950/60 border border-slate-800 text-center space-y-1.5">
                    <Users className="w-7 h-7 mx-auto text-slate-600" />
                    <p className="text-xs sm:text-sm font-extrabold text-slate-300">
                      No friends yet. Share your code to add friends!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {friends.map((friend) => {
                      const alreadyInvited = Boolean(sentInviteUids[friend.uid]);
                      const isSending = sendingInviteUid === friend.uid;

                      return (
                        <div
                          key={friend.uid}
                          className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <ProfileFrameAvatar
                              photoUrl={friend.photoUrl}
                              name={friend.name}
                              frameId={friend.equippedFrame}
                              size="sm"
                              showOnlineDot
                              online={friend.isOnlineNow}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-xs sm:text-sm text-white truncate">
                                  {friend.name}
                                </span>
                                <span className="text-xs shrink-0">{friend.flag}</span>
                              </div>
                              <div className="text-[10.5px] font-bold text-slate-300 truncate">
                                Level {friend.level} • {friend.rankName}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] font-bold">
                                <span className="text-amber-300 truncate">🏍️ {friend.bikeName}</span>
                                <span className="text-slate-600">•</span>
                                <span
                                  className={`inline-flex items-center gap-1 shrink-0 ${
                                    friend.isOnlineNow ? 'text-emerald-400' : 'text-slate-400'
                                  }`}
                                >
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      friend.isOnlineNow
                                        ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]'
                                        : 'bg-slate-500'
                                    }`}
                                  />
                                  {friend.isOnlineNow ? 'Online' : 'Offline'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isSending || alreadyInvited}
                            onClick={() => handleSendRace(friend)}
                            className={`shrink-0 px-3 py-2 rounded-xl font-black text-xs uppercase tracking-wide inline-flex items-center gap-1 transition cursor-pointer active:scale-95 ${
                              alreadyInvited
                                ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                                : 'bg-gradient-to-r from-orange-500 to-amber-400 hover:brightness-110 text-slate-950 shadow-sm'
                            }`}
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>
                              {isSending ? '...' : alreadyInvited ? 'Sent' : 'Race'}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
