import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { App as NativeApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { ExitDialog } from "./components/ExitDialog.jsx";
import { NoticeDialog } from "./components/NoticeDialog.jsx";
import { Backdrop } from "./components/ui.jsx";
import { STORAGE_KEYS } from "./game/constants.js";
import { buildRound } from "./game/rules.js";
import {
  loadGameState,
  writeStorage,
} from "./game/storage.js";
import { DebateScreen } from "./screens/DebateScreen.jsx";
import { HomeScreen } from "./screens/HomeScreen.jsx";
import { ResultScreen } from "./screens/ResultScreen.jsx";
import { RoleRevealScreen } from "./screens/RoleRevealScreen.jsx";
import { SetupScreen } from "./screens/SetupScreen.jsx";
import { VoteScreen } from "./screens/VoteScreen.jsx";

const IS_NATIVE = Capacitor.isNativePlatform();

const BACK_TARGETS = Object.freeze({
  settings: "home",
  vote: "debate",
  result: "settings",
});

const getDeviceProfile = () => {
  const userAgent =
    typeof navigator === "undefined"
      ? ""
      : navigator.userAgent || "";
  const mobile = /android|ipad|iphone/i.test(userAgent);
  const compact =
    mobile ||
    (typeof window !== "undefined" && window.innerWidth < 600);
  const reduceMotion =
    typeof window !== "undefined" &&
    Boolean(
      window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches,
    );
  return {
    compact,
    lowFx: compact || reduceMotion,
  };
};

export default function App() {
  const [saved] = useState(loadGameState);
  const [screen, setScreen] = useState("home");
  const [config, setConfig] = useState(saved.config);
  const [players, setPlayers] = useState(saved.players);
  const [packages, setPackages] = useState(saved.packages);
  const [round, setRound] = useState(null);
  const [revealIndex, setRevealIndex] = useState(0);
  const [vote, setVote] = useState(null);
  const [debateDeadline, setDebateDeadline] =
    useState(null);
  const [roundNotice, setRoundNotice] = useState(null);
  const [showExit, setShowExit] = useState(false);
  const [deviceProfile] = useState(getDeviceProfile);

  const screenRef = useRef(screen);
  const debateDeadlineRef = useRef(null);
  const skipNextHistoryPush = useRef(false);
  const exitingRef = useRef(false);

  const updateDeadline = useCallback((value) => {
    debateDeadlineRef.current = value;
    setDebateDeadline(value);
  }, []);

  const getBackTarget = useCallback((current) => {
    if (current === "cover" || current === "debate") {
      return null;
    }
    if (
      current === "vote" &&
      (debateDeadlineRef.current === null ||
        Date.now() >= debateDeadlineRef.current)
    ) {
      return null;
    }
    return BACK_TARGETS[current] ?? "home";
  }, []);

  const showBlockedBack = useCallback((current) => {
    if (current === "vote") {
      setRoundNotice({
        title: "El debate ya terminó",
        message:
          "Completa la votación para continuar. Volver al debate ya no está disponible.",
      });
      return;
    }
    setRoundNotice({
      title: "La ronda está en curso",
      message:
        "No puedes volver a las tarjetas ni reiniciar los roles. Completa la ronda para cambiar la configuración.",
    });
  }, []);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    if (skipNextHistoryPush.current) {
      skipNextHistoryPush.current = false;
      return;
    }
    if (screen === "home") {
      window.history.replaceState({ screen: "home" }, "");
    } else {
      window.history.pushState({ screen }, "");
    }
  }, [screen]);

  useEffect(() => {
    const handlePopState = () => {
      const current = screenRef.current;
      if (current === "home") {
        if (exitingRef.current) {
          window.history.back();
          return;
        }
        setShowExit(true);
        return;
      }
      const target = getBackTarget(current);
      if (!target) {
        window.history.pushState({ screen: current }, "");
        showBlockedBack(current);
        return;
      }
      skipNextHistoryPush.current = true;
      screenRef.current = target;
      setScreen(target);
    };
    window.addEventListener("popstate", handlePopState);
    return () =>
      window.removeEventListener("popstate", handlePopState);
  }, [getBackTarget, showBlockedBack]);

  useEffect(() => {
    if (!IS_NATIVE) return undefined;
    let active = true;
    let subscription;
    NativeApp.addListener("backButton", () => {
      if (screenRef.current === "home") {
        setShowExit(true);
        return;
      }
      const current = screenRef.current;
      const target = getBackTarget(current);
      if (!target) {
        showBlockedBack(current);
        return;
      }
      skipNextHistoryPush.current = true;
      screenRef.current = target;
      setScreen(target);
    }).then((handle) => {
      if (active) {
        subscription = handle;
      } else {
        handle.remove();
      }
    });
    return () => {
      active = false;
      subscription?.remove();
    };
  }, [getBackTarget, showBlockedBack]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.config, config);
  }, [config]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.players, players);
  }, [players]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.packages, packages);
  }, [packages]);

  const navigateBack = useCallback(() => {
    const current = screenRef.current;
    const target = getBackTarget(current);
    if (!target) {
      showBlockedBack(current);
      return;
    }
    skipNextHistoryPush.current = true;
    screenRef.current = target;
    setScreen(target);
  }, [getBackTarget, showBlockedBack]);

  const handleBackButton = useCallback(() => {
    if (IS_NATIVE) {
      navigateBack();
    } else {
      window.history.back();
    }
  }, [navigateBack]);

  const startGame = useCallback(() => {
    const nextRound = buildRound({
      players,
      config,
      packages,
    });
    if (!nextRound) return false;
    setRound(nextRound);
    setRevealIndex(0);
    setVote(null);
    updateDeadline(null);
    setScreen("cover");
    return true;
  }, [config, packages, players, updateDeadline]);

  const openSetup = useCallback(
    () => setScreen("settings"),
    [],
  );

  const quickPlay = useCallback(() => {
    if (!startGame()) openSetup();
  }, [openSetup, startGame]);

  const nextPlayer = useCallback(
    () => setRevealIndex((index) => index + 1),
    [],
  );

  const startDebate = useCallback(() => {
    if (!round) return;
    updateDeadline(
      Date.now() + round.debateSeconds * 1000,
    );
    setScreen("debate");
  }, [round, updateDeadline]);

  const goToVote = useCallback(
    () => setScreen("vote"),
    [],
  );

  const confirmVote = useCallback((playerId) => {
    setVote(playerId);
    setScreen("result");
  }, []);

  const returnToSetup = useCallback(() => {
    setRound(null);
    setRevealIndex(0);
    setVote(null);
    updateDeadline(null);
    setScreen("settings");
  }, [updateDeadline]);

  const exitGame = useCallback(async () => {
    setShowExit(false);
    exitingRef.current = true;
    if (IS_NATIVE) {
      await NativeApp.exitApp();
      exitingRef.current = false;
      return;
    }
    window.history.back();
  }, []);

  const cancelExit = useCallback(() => {
    exitingRef.current = false;
    setShowExit(false);
  }, []);

  const result = useMemo(() => {
    if (!round || vote === null) return null;
    return {
      civiliansWon: round.impostorIds.includes(vote),
      impostors: players.filter((player) =>
        round.impostorIds.includes(player.id),
      ),
      voted: players.find(
        (player) => player.id === vote,
      ),
    };
  }, [players, round, vote]);

  const currentPlayer =
    round?.revealOrder[revealIndex] ?? null;
  const currentAssignment = currentPlayer
    ? round.assignments[currentPlayer.id]
    : null;

  return (
    <div
      className={`root${
        deviceProfile.lowFx ? " low-fx" : ""
      }`}
    >
      <Backdrop compact={deviceProfile.compact} />

      {screen === "home" && (
        <HomeScreen
          onPlay={quickPlay}
          onSetup={openSetup}
          config={config}
          playerCount={players.length}
        />
      )}

      {screen === "settings" && (
        <SetupScreen
          config={config}
          setConfig={setConfig}
          players={players}
          setPlayers={setPlayers}
          packages={packages}
          setPackages={setPackages}
          onBack={handleBackButton}
          onStart={startGame}
        />
      )}

      {screen === "cover" &&
        round &&
        currentPlayer &&
        currentAssignment && (
          <RoleRevealScreen
            key={`cover-${currentPlayer.id}-${revealIndex}`}
            player={currentPlayer}
            assignment={currentAssignment}
            isLast={
              revealIndex === round.revealOrder.length - 1
            }
            onNext={nextPlayer}
            onStartDebate={startDebate}
          />
        )}

      {screen === "debate" && round && (
        <DebateScreen
          deadline={debateDeadline}
          totalSeconds={round.debateSeconds}
          players={players}
          debateOrder={round.debateOrder}
          debateShuffled={round.debateWasShuffled}
          onVote={goToVote}
        />
      )}

      {screen === "vote" && (
        <VoteScreen
          players={players}
          onConfirm={confirmVote}
        />
      )}

      {screen === "result" && round && result && (
        <ResultScreen
          civiliansWon={result.civiliansWon}
          impostors={result.impostors}
          targetWord={round.targetWord.p}
          voted={result.voted}
          mode={round.mode}
          wasRandom={round.wasRandom}
          assignments={round.assignments}
          players={players}
          onPlayAgain={startGame}
          onChangeSetup={returnToSetup}
        />
      )}

      {showExit && (
        <ExitDialog
          onCancel={cancelExit}
          onConfirm={exitGame}
        />
      )}
      {roundNotice && (
        <NoticeDialog
          title={roundNotice.title}
          message={roundNotice.message}
          onClose={() => setRoundNotice(null)}
        />
      )}
    </div>
  );
}
