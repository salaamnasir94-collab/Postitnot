import { useState, useEffect, useCallback } from "react";
import * as Icons from "lucide-react";
import type { PlatformId, RoomId, PlayerState, WeaponId } from "@/types";
import { ROOMS } from "@/data";
import { primeAudio, playSound } from "@/sound";
import {
  loadPlayer,
  savePlayer,
  claimDaily,
  spendAmmo,
  claimContactBonus,
  applyReferralBonus,
  setReferredBy,
  expireBonusKit,
  canClaimDaily,
  grantPurchase,
  consumeGasolineUse,
  consumeMoshUse,
  recordRound,
  claimRoundReward,
  ROUND_REWARD_AMMO,
} from "@/store";
import { recordReferral, countReferrals } from "@/supabase";
import { startCheckout, verifyCheckout } from "@/checkout";
import { logInstallOnce, logShare, logReward, logPurchase, logEvent } from "@/analytics";
import { HomeScreen } from "@/components/HomeScreen";
import { PlatformPicker } from "@/components/PlatformPicker";
import { PostComposer } from "@/components/PostComposer";
import { RoomSelector } from "@/components/RoomSelector";
import { RageRoom } from "@/components/RageRoom";
import { PhoneAlert } from "@/components/PhoneAlert";
import { PurchaseModal } from "@/components/PurchaseModal";
import { ShopModal } from "@/components/ShopModal";
import { DailyRewardModal } from "@/components/DailyRewardModal";
import { ReferralModal } from "@/components/ReferralModal";
import { ProfileModal } from "@/components/ProfileModal";
import { StarCenterModal } from "@/components/StarCenterModal";
import { FeedbackModal } from "@/components/FeedbackModal";
import { MembershipModal } from "@/components/MembershipModal";
import { RageProfileModal } from "@/components/RageProfileModal";
import { VoidOverlay } from "@/components/VoidOverlay";
import { useCaptureDetection } from "@/useCaptureDetection";
import { fetchMembership, type MembershipStatus } from "@/membership";
import { SmashRoom } from "@/components/SmashRoom";
import { RageJournal } from "@/components/RageJournal";
import { ZenMode } from "@/components/ZenMode";
import {
  currentRageMeter,
  dropRageMeter,
  saveSmashBest,
} from "@/store";
import type { Room } from "@/types";

type Screen = "home" | "platform" | "composer" | "rooms" | "rage"
  | "smash" | "journal" | "zen";

type Modal =
  | { kind: "shop" }
  | { kind: "daily" }
  | { kind: "referral" }
  | { kind: "profile" }
  | { kind: "feedback" }
  | { kind: "starcenter" }
  | { kind: "membership"; justPurchased?: boolean }
  | { kind: "rageprofile" }
  | { kind: "purchase"; room: Room }
  | null;

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [platform, setPlatform] = useState<PlatformId | null>(null);
  const [postText, setPostText] = useState("");
  const [postImage, setPostImage] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomId>("shooting-range");
  const [alertOn, setAlertOn] = useState(true);
  const [player, setPlayer] = useState<PlayerState>(() => loadPlayer());
  const [modal, setModal] = useState<Modal>(null);
  const [showAlert, setShowAlert] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutSuccess, setCheckoutSuccess] = useState<string | null>(null);
  const [roundRewardNotice, setRoundRewardNotice] = useState<string | null>(null);
  const [membership, setMembership] = useState<MembershipStatus | null>(null);
  const [voidActive, setVoidActive] = useState(false);
  const [meter, setMeter] = useState(() => currentRageMeter(loadPlayer()));

  // Persist player state on every change + keep the meter ticking
  useEffect(() => {
    savePlayer(player);
  }, [player]);

  useEffect(() => {
    const iv = setInterval(() => setMeter(currentRageMeter(player)), 30000);
    return () => clearInterval(iv);
  }, [player]);

  // Expire bonus kits + log install + load membership on mount
  useEffect(() => {
    setPlayer((p) => expireBonusKit(p));
    logInstallOnce();
    fetchMembership().then(setMembership);
  }, []);

  // Screen capture detection: blur everything with the VOID stamp
  useCaptureDetection(() => {
    setVoidActive(true);
    // Allow dismissal by tapping after 2s so the app isn't permanently stuck
    setTimeout(() => {
      setVoidActive(false);
    }, 2000);
  });

  // Handle return from Stripe checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get("checkout");
    const sessionId = params.get("session_id");

    if (checkout === "success" && sessionId) {
      // Clean the URL immediately
      window.history.replaceState({}, "", window.location.pathname);
      (async () => {
        const result = await verifyCheckout(sessionId);
        if (result.ok && result.itemType && result.itemId) {
          if (result.itemType === "membership") {
            const m = await fetchMembership();
            setMembership(m);
            setModal({ kind: "membership", justPurchased: true });
          } else {
            const itemType = result.itemType as "ammo" | "weapon" | "room";
            const itemId = result.itemId;
            const ammo = result.ammo ?? 0;
            setPlayer((p) => grantPurchase(p, itemType, itemId, ammo));
            setCheckoutSuccess("Payment confirmed! Your purchase has been added.");
          }
        } else {
          setCheckoutError(
            result.error ?? "We couldn't confirm your payment yet. It may take a moment.",
          );
        }
      })();
    } else if (checkout === "cancelled") {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const toggleAlert = () => {
    setAlertOn((v) => !v);
    try {
      localStorage.setItem("rage_alert_on", alertOn ? "off" : "on");
    } catch {
      /* noop */
    }
  };

  const handleStart = () => {
    primeAudio();
    if (alertOn) {
      setShowAlert(true);
    } else {
      setScreen("platform");
    }
  };

  const handlePickPlatform = (id: PlatformId) => {
    setPlatform(id);
    setPostImage(null);
    setScreen("composer");
  };

  const handleCompose = (text: string, image: string | null) => {
    setPostText(text);
    setPostImage(image);
    setScreen("rooms");
  };

  const handlePickRoom = (id: RoomId) => {
    setRoom(id);
    setScreen("rage");
  };

  // Economy actions — all purchases go through Stripe checkout
  const beginCheckout = async (
    itemType: "ammo" | "weapon" | "room",
    itemId: string,
  ) => {
    setCheckoutBusy(true);
    setCheckoutError(null);
    const result = await startCheckout(itemType, itemId);
    setCheckoutBusy(false);
    if (result.url) {
      window.location.href = result.url;
    } else {
      setCheckoutError(result.error ?? "Could not start checkout. Please try again.");
    }
  };

  const handleBuyAmmo = (packId: string) => {
    setModal(null);
    logPurchase("ammo", packId, 0); // amount confirmed server-side
    void beginCheckout("ammo", packId);
  };

  const handleBuyWeapon = (id: WeaponId) => {
    setModal(null);
    logPurchase("weapon", id, 0);
    void beginCheckout("weapon", id);
  };

  const handleBuyRoom = (id: RoomId) => {
    setModal(null);
    logPurchase("room", id, 0);
    void beginCheckout("room", id);
  };

  const handleSpendAmmo = (amount: number) => {
    setPlayer((p) => spendAmmo(p, amount));
  };

  const handleClaimDaily = () => {
    setPlayer((p) => claimDaily(p));
    logReward("daily", 60);
  };

  const handleSaveContact = (contact: { phone?: string; email?: string }) => {
    setPlayer((p) => claimContactBonus(p, contact));
    logReward("contact", 100);
    setModal(null);
  };

  const handleEnterReferralCode = useCallback(
    async (code: string) => {
      const result = await recordReferral(player.referralCode, code);
      if (!result.ok) return false;
      setPlayer((p) => setReferredBy(p, code));
      logReward("referral-received", 60);
      return true;
    },
    [player.referralCode],
  );

  // Poll referral counts for the current player's code
  useEffect(() => {
    let cancelled = false;
    countReferrals(player.referralCode).then((count) => {
      if (cancelled) return;
      setPlayer((p) => {
        if (p.totalReferrals === count) return p;
        return { ...p, totalReferrals: count };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [player.referralCode, player.totalReferrals]);

  // When a new referral is detected, grant the bonus kit
  useEffect(() => {
    if (player.totalReferrals > player.claimedReferrals) {
      setPlayer((p) => ({
        ...applyReferralBonus(p),
        claimedReferrals: p.totalReferrals,
      }));
      logReward("referral-given", 60);
    }
  }, [player.totalReferrals, player.claimedReferrals]);

  // Round completion: count it, log duration, grant limited ammo reward
  const handleRoundComplete = useCallback((seconds: number) => {
    let earned = false;
    setPlayer((p) => {
      const result = recordRound(p, seconds);
      earned = result.rewardEarned;
      return result.state;
    });
    setTimeout(() => {
      if (earned) {
        setPlayer((p) => claimRoundReward(p));
        logReward("round", ROUND_REWARD_AMMO);
        setRoundRewardNotice(`Round reward: +${ROUND_REWARD_AMMO} free ammo!`);
        setTimeout(() => setRoundRewardNotice(null), 5000);
      }
    }, 0);
  }, []);

  const handleKeepRaging = useCallback(() => {
    // Continuing counts as another round when eventually finished
  }, []);

  // ---- Smash Room / Journal / Zen session handlers ----
  const handleSmashSessionDrop = useCallback(() => {
    setPlayer((p) => dropRageMeter(p, 25));
    setMeter((m) => Math.max(0, m - 25));
  }, []);

  const handleSmashBest = useCallback((smashed: number) => {
    setPlayer((p) => saveSmashBest(p, smashed));
  }, []);

  const handleJournalBurn = useCallback((intensity: number) => {
    setPlayer((p) => dropRageMeter(p, 8 + intensity * 1.5));
    setMeter((m) => Math.max(0, m - (8 + intensity * 1.5)));
    logEvent({ eventType: "session", itemId: "journal_burn", value: intensity });
  }, []);

  const handleZenComplete = useCallback(() => {
    setPlayer((p) => dropRageMeter(p, 12));
    setMeter((m) => Math.max(0, m - 12));
    setScreen("home");
  }, []);

  const handleEnterFromAlert = () => {
    setShowAlert(false);
    setScreen("platform");
  };

  const handleProceedFromAlert = () => {
    setShowAlert(false);
    setScreen("platform");
  };

  const alertPlatform: PlatformId | null = showAlert ? "instagram" : platform;

  return (
    <>
      {screen === "home" && (
        <HomeScreen
          onStart={handleStart}
          alertOn={alertOn}
          onToggleAlert={toggleAlert}
          ownedCount={player.ownedRooms.length}
          ammo={player.ammo}
          onOpenShop={() => setModal({ kind: "shop" })}
          onOpenDaily={() => setModal({ kind: "daily" })}
          onOpenReferral={() => setModal({ kind: "referral" })}
          onOpenProfile={() => setModal({ kind: "profile" })}
          onOpenFeedback={() => setModal({ kind: "feedback" })}
          onOpenStarCenter={() => setModal({ kind: "starcenter" })}
          onOpenMembership={() => setModal({ kind: "membership" })}
          onOpenRageProfile={() => setModal({ kind: "rageprofile" })}
          onShared={() => logShare(player.referralCode)}
          canClaimDaily={canClaimDaily(player)}
          rounds={player.rounds}
          isMember={membership?.active ?? false}
          meter={meter}
          smashBest={player.smashBest}
          onStartSmash={() => setScreen("smash")}
          onStartJournal={() => setScreen("journal")}
          onStartZen={() => setScreen("zen")}
        />
      )}

      {screen === "smash" && (
        <SmashRoom
          isMember={membership?.active ?? false}
          onSessionDrop={handleSmashSessionDrop}
          onBestUpdate={handleSmashBest}
          onExit={() => setScreen("home")}
        />
      )}

      {screen === "journal" && (
        <RageJournal onBurn={handleJournalBurn} onExit={() => setScreen("home")} />
      )}

      {screen === "zen" && (
        <ZenMode onComplete={handleZenComplete} onExit={() => setScreen("home")} />
      )}

      {screen === "platform" && (
        <PlatformPicker
          onPick={handlePickPlatform}
          onBack={() => setScreen("home")}
        />
      )}

      {screen === "composer" && platform && (
        <PostComposer
          platform={platform}
          onCompose={handleCompose}
          onBack={() => setScreen("platform")}
        />
      )}

      {screen === "rooms" && (
        <RoomSelector
          ownedPremium={player.ownedRooms}
          onPick={handlePickRoom}
          onPurchase={(id) => {
            const r = ROOMS.find((x) => x.id === id)!;
            setModal({ kind: "purchase", room: r });
          }}
          onBack={() => setScreen("composer")}
        />
      )}

      {screen === "rage" && platform && (
        <RageRoom
          platform={platform}
          room={room}
          postText={postText}
          postImage={postImage}
          ammo={player.ammo}
          ownedWeapons={player.ownedWeapons}
          isMember={membership?.active ?? false}
          gasolineUses={player.gasolineUses}
          moshUses={player.moshUses}
          moshFreeUsed={player.moshFreeUsed}
          kickShoe={player.kickShoe}
          kickStyle={player.kickStyle}
          round={player.rounds + 1}
          crowdUnlocked={true}
          onSpendAmmo={handleSpendAmmo}
          onUseGasoline={() => setPlayer((p) => consumeGasolineUse(p))}
          onUseMosh={() => setPlayer((p) => consumeMoshUse(p))}
          onSetKickShoe={(n) => setPlayer((p) => ({ ...p, kickShoe: n }))}
          onSetKickStyle={(n) => setPlayer((p) => ({ ...p, kickStyle: n }))}
          onOpenShop={() => setModal({ kind: "shop" })}
          onOpenMembership={() => setModal({ kind: "membership" })}
          onRoundComplete={handleRoundComplete}
          onKeepRaging={handleKeepRaging}
          onExit={() => setScreen("home")}
          onChangeRoom={() => setScreen("rooms")}
        />
      )}

      {/* Modals */}
      {modal?.kind === "shop" && (
        <ShopModal
          ammo={player.ammo}
          ownedWeapons={player.ownedWeapons}
          onBuyAmmo={handleBuyAmmo}
          onBuyWeapon={handleBuyWeapon}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === "daily" && (
        <DailyRewardModal
          streak={player.streak}
          canClaim={canClaimDaily(player)}
          onClaim={handleClaimDaily}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === "referral" && (
        <ReferralModal
          referralCode={player.referralCode}
          referredBy={player.referredBy}
          totalReferrals={player.totalReferrals}
          onEnterCode={handleEnterReferralCode}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === "profile" && (
        <ProfileModal
          contact={player.contact}
          claimed={player.contactBonusClaimed}
          onSave={handleSaveContact}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === "purchase" && (
        <PurchaseModal
          room={modal.room}
          onConfirm={() => handleBuyRoom(modal.room.id)}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === "feedback" && (
        <FeedbackModal onClose={() => setModal(null)} />
      )}

      {modal?.kind === "starcenter" && (
        <StarCenterModal onClose={() => setModal(null)} />
      )}

      {modal?.kind === "membership" && (
        <MembershipModal
          justPurchased={modal.justPurchased}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === "rageprofile" && (
        <RageProfileModal onClose={() => setModal(null)} />
      )}

      {/* VOID capture shield */}
      {voidActive && <VoidOverlay />}

      {/* Round reward toast */}
      {roundRewardNotice && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-xl bg-amber-500 text-black font-bold shadow-xl flex items-center gap-2">
          <Icons.Gift className="w-4 h-4" />
          {roundRewardNotice}
        </div>
      )}

      {/* Checkout processing overlay */}
      {checkoutBusy && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-14 h-14 mx-auto rounded-full border-4 border-white/10 border-t-amber-400 animate-spin mb-4" />
            <p className="text-white font-medium">Opening secure checkout...</p>
          </div>
        </div>
      )}

      {/* Checkout result banners */}
      {checkoutSuccess && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-xl bg-green-600 text-white font-semibold shadow-xl">
          {checkoutSuccess}
          <button
            onClick={() => setCheckoutSuccess(null)}
            className="ml-3 text-white/80 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
      {checkoutError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-xl bg-red-600 text-white font-semibold shadow-xl">
          {checkoutError}
          <button
            onClick={() => setCheckoutError(null)}
            className="ml-3 text-white/80 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      <PhoneAlert
        platform={alertPlatform}
        alertOn={showAlert}
        onEnterRageRoom={handleEnterFromAlert}
        onProceedAnyway={handleProceedFromAlert}
        onToggleAlert={toggleAlert}
      />
    </>
  );
}
