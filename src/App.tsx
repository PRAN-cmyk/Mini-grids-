import { useCallback, useEffect, useRef, useState } from 'react';
import { Flag, Home, Play, RotateCcw } from 'lucide-react';
import { GarageScreen } from './components/GarageScreen';
import { ActiveMenuModal, MainMenu } from './components/MainMenu';
import { MenuModals } from './components/MenuModals';
import { RaceHud } from './components/RaceHud';
import { RaceResultModal } from './components/RaceResultModal';
import { BOSSES_CATALOG, TRACKS_CATALOG } from './data/catalog';
import { CarInputState } from './game/physics';
import {
  applyRaceResult,
  claimAchievement,
  claimDailyReward,
  claimMission,
  createInitialProgress,
  getCarColor,
  getCarCustomization,
  getCarDamagePct,
  getCarSpec,
  getCarUpgrades,
  loadProgress,
  purchaseBodyKit,
  purchaseCar,
  purchaseShopBundle,
  purchaseUpgrade,
  repairCar,
  saveProgress,
  updateCarCustomization,
} from './game/progression';
import { raceAudio } from './three/audio';
import { RaceCanvas, RaceFinishPayload } from './three/RaceCanvas';
import {
  BodyKitStyle,
  CarCustomization,
  GameModeId,
  GameScreenState,
  GameSettings,
  PlayerProgress,
  RaceResultSummary,
  RaceTelemetry,
  UpgradeKey,
} from './types/game';

const INITIAL_TELEMETRY: RaceTelemetry = {
  mode: 'street',
  difficulty: 'NORMAL',
  weather: 'clear',
  timeOfDay: 'night',
  speedKmh: 0,
  gear: 1,
  rpm: 1100,
  rpmNorm: 0.12,
  nitro: 100,
  nitroActive: false,
  absActive: false,
  tcActive: false,
  handbrakeActive: false,
  damagePct: 0,
  position: 4,
  totalRacers: 4,
  lap: 1,
  totalLaps: 2,
  raceTimeSec: 0,
  countdownValue: 3,
  wrongWay: false,
  nearMissCombo: 0,
  overtakesCount: 0,
  driftScore: 0,
  currentDriftPoints: 0,
  driftMultiplier: 1,
  wantedLevel: 0,
  escapeProgress: 0,
  bustedProgress: 0,
  policeUnitsCount: 0,
  helicopterActive: false,
  policeCallout: null,
  objectiveLabel: 'STREET RACING',
  objectiveProgressText: 'BEAT 3 CITY RIVALS',
  bonusPopup: null,
  fps: 60,
  minimapPoints: [],
  playerNormPos: { x: 0.5, y: 0.5, heading: 0 },
  rivalNormPositions: [],
  policeNormPositions: [],
  repairNormPositions: [],
  lapBannerText: null,
};

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [selectedTrackId, setSelectedTrackId] = useState<string>(TRACKS_CATALOG[0].id);
  const [selectedMode, setSelectedMode] = useState<GameModeId>('street');
  const [selectedBossId, setSelectedBossId] = useState<string | undefined>(BOSSES_CATALOG[0].id);
  const [screenState, setScreenState] = useState<GameScreenState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const [activeModal, setActiveModal] = useState<ActiveMenuModal>(null);
  const [raceNonce, setRaceNonce] = useState<number>(1);
  const [telemetry, setTelemetry] = useState<RaceTelemetry>(INITIAL_TELEMETRY);
  const [raceResult, setRaceResult] = useState<RaceResultSummary | null>(null);

  const touchInputRef = useRef<CarInputState>({
    accelerate: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    nitro: false,
    handbrake: false,
    shiftUp: false,
    shiftDown: false,
  });

  // Sync game state machine to body dataset
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Persist progress whenever it updates
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const clearTouchInputs = () => {
    touchInputRef.current.accelerate = false;
    touchInputRef.current.brake = false;
    touchInputRef.current.steerLeft = false;
    touchInputRef.current.steerRight = false;
    touchInputRef.current.nitro = false;
    touchInputRef.current.handbrake = false;
    touchInputRef.current.shiftUp = false;
    touchInputRef.current.shiftDown = false;
  };

  const startRace = useCallback(
    (opts?: { trackId?: string; mode?: GameModeId; bossId?: string }) => {
      raceAudio.unlock();
      raceAudio.playClick();
      const nextTrack = opts?.trackId ?? selectedTrackId;
      const nextMode = opts?.mode ?? selectedMode;
      const nextBoss = opts?.bossId ?? selectedBossId;

      if (opts?.trackId) setSelectedTrackId(opts.trackId);
      if (opts?.mode) setSelectedMode(opts.mode);
      if (opts?.bossId) setSelectedBossId(opts.bossId);

      if (!progress.driverName.trim()) {
        setProgress((prev) => ({ ...prev, driverName: 'ACE_RACER' }));
      }
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      clearTouchInputs();
      setActiveModal(null);
      setRaceResult(null);
      setTelemetry({
        ...INITIAL_TELEMETRY,
        mode: nextMode,
        difficulty: progress.settings.difficulty,
        weather: progress.settings.weather,
        timeOfDay: progress.settings.timeOfDay,
      });
      setRaceNonce((n) => n + 1);
      setScreenState('playing');
    },
    [selectedTrackId, selectedMode, selectedBossId, progress.settings],
  );

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleToggleCamera = useCallback(() => {
    raceAudio.playClick();
    const modes: Array<GameSettings['cameraMode']> = ['chase', 'far', 'hood', 'cinematic'];
    setProgress((prev) => {
      const idx = modes.indexOf(prev.settings.cameraMode);
      const nextMode = modes[(idx + 1) % modes.length];
      return {
        ...prev,
        settings: { ...prev.settings, cameraMode: nextMode },
      };
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextSfx = !prev.settings.sfxEnabled;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          sfxEnabled: nextSfx,
          engineAudioEnabled: nextSfx,
        },
      };
    });
  }, []);

  // Global keyboard shortcuts (Title start, Pause, Camera, Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (screenState === 'title' && !activeModal) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startRace();
          return;
        }
      }

      if (screenState === 'playing') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          clearTouchInputs();
          setScreenState('paused');
        } else if (e.code === 'KeyC') {
          handleToggleCamera();
        } else if (e.code === 'KeyM') {
          handleToggleMute();
        }
      } else if (screenState === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setScreenState('playing');
        }
      } else if (activeModal && e.code === 'Escape') {
        setActiveModal(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenState, activeModal, startRace, handleToggleCamera, handleToggleMute]);

  const handleRaceFinish = useCallback((payload: RaceFinishPayload) => {
    setProgress((prev) => {
      const { nextProgress, summary } = applyRaceResult(prev, payload);
      setRaceResult(summary);
      return nextProgress;
    });
    setScreenState('gameover');
  }, []);

  const handleFinishFreeroam = useCallback(() => {
    raceAudio.playFinishFanfare();
    const spec = getCarSpec(progress.selectedCarId);
    const color = getCarColor(progress, progress.selectedCarId);
    handleRaceFinish({
      trackId: selectedTrackId,
      mode: 'freeroam',
      difficulty: progress.settings.difficulty,
      won: true,
      position: 1,
      totalTimeSec: Math.max(5, telemetry.raceTimeSec),
      bestLapSec: Math.max(5, telemetry.raceTimeSec),
      topSpeedKmh: Math.max(telemetry.speedKmh, 120),
      nearMisses: telemetry.nearMissCombo,
      overtakes: telemetry.overtakesCount,
      driftScore: telemetry.driftScore + telemetry.currentDriftPoints,
      wantedEscaped: telemetry.wantedLevel > 0 ? 1 : 0,
      damagePct: telemetry.damagePct,
      standings: [
        {
          id: 'player',
          name: progress.driverName,
          carName: spec.name,
          color,
          position: 1,
          finishTimeSec: telemetry.raceTimeSec,
          isPlayer: true,
        },
      ],
    });
  }, [progress, selectedTrackId, telemetry, handleRaceFinish]);

  const currentCarColor = getCarColor(progress, progress.selectedCarId);
  const currentCarUpgrades = getCarUpgrades(progress, progress.selectedCarId);
  const currentCarCustomization = getCarCustomization(progress, progress.selectedCarId);
  const currentCarDamagePct = getCarDamagePct(progress, progress.selectedCarId);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#05070e]">
      {/* Persistent 3D World Canvas */}
      <RaceCanvas
        screenState={screenState === 'garage' ? 'title' : screenState}
        trackId={selectedTrackId}
        mode={selectedMode}
        bossId={selectedMode === 'boss' ? selectedBossId : undefined}
        selectedCarId={progress.selectedCarId}
        carColor={currentCarColor}
        carUpgrades={currentCarUpgrades}
        carCustomization={currentCarCustomization}
        initialDamagePct={currentCarDamagePct}
        driverName={progress.driverName}
        settings={progress.settings}
        raceNonce={raceNonce}
        hidden={screenState === 'garage'}
        touchInputRef={touchInputRef}
        onTelemetry={setTelemetry}
        onRaceFinish={handleRaceFinish}
      />

      {/* Main Menu */}
      {screenState === 'title' && (
        <MainMenu
          progress={progress}
          selectedTrackId={selectedTrackId}
          selectedMode={selectedMode}
          selectedBossId={selectedBossId}
          onSelectTrack={(id) => {
            raceAudio.playClick();
            setSelectedTrackId(id);
          }}
          onPlayNow={() => startRace()}
          onOpenGarage={() => {
            raceAudio.playClick();
            setActiveModal(null);
            setScreenState('garage');
          }}
          onOpenModal={(m) => {
            raceAudio.playClick();
            setActiveModal(m);
          }}
        />
      )}

      {/* Active Racing HUD */}
      {screenState === 'playing' && (
        <RaceHud
          telemetry={telemetry}
          settings={progress.settings}
          touchInputRef={touchInputRef}
          onToggleCamera={handleToggleCamera}
          onToggleMute={handleToggleMute}
          onPause={() => {
            clearTouchInputs();
            setScreenState('paused');
          }}
          onEndFreeroam={selectedMode === 'freeroam' ? handleFinishFreeroam : undefined}
        />
      )}

      {/* Pause Modal */}
      {screenState === 'paused' && (
        <div className="fixed inset-0 z-30 bg-[#040711]/85 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#080e1d] border-2 border-cyan-400/50 rounded-lg p-6 shadow-2xl space-y-5 text-center">
            <div>
              <div className="text-[11px] font-bold tracking-widest text-pink-400 uppercase">
                RACE PAUSED
              </div>
              <h2 className="text-3xl font-black italic text-white mt-0.5">PAUSED</h2>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  raceAudio.playClick();
                  setScreenState('playing');
                }}
                className="w-full py-3 rounded-md bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                RESUME RACE
              </button>
              {selectedMode === 'freeroam' && (
                <button
                  type="button"
                  onClick={handleFinishFreeroam}
                  className="w-full py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2"
                >
                  <Flag className="w-4 h-4" />
                  BANK STUNTS & FINISH ROAM
                </button>
              )}
              <button
                type="button"
                onClick={() => startRace()}
                className="w-full py-2.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                RESTART EVENT
              </button>
              <button
                type="button"
                onClick={() => {
                  raceAudio.playClick();
                  setScreenState('title');
                }}
                className="w-full py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" />
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Race Result Screen */}
      {screenState === 'gameover' && raceResult && (
        <RaceResultModal
          result={raceResult}
          onPlayAgain={() => startRace()}
          onMainMenu={() => {
            raceAudio.playClick();
            setRaceResult(null);
            setScreenState('title');
          }}
        />
      )}

      {/* 3D Garage Screen */}
      {screenState === 'garage' && (
        <GarageScreen
          progress={progress}
          onSelectCar={(carId) => {
            raceAudio.playClick();
            setProgress((prev) =>
              prev.ownedCarIds.includes(carId) ? { ...prev, selectedCarId: carId } : prev,
            );
          }}
          onPurchaseCar={(carId) => {
            raceAudio.playClick();
            setProgress((prev) => purchaseCar(prev, carId) ?? prev);
          }}
          onUpdateCustomization={(carId: string, patch: Partial<CarCustomization>) => {
            raceAudio.playClick();
            setProgress((prev) => updateCarCustomization(prev, carId, patch));
          }}
          onPurchaseBodyKit={(carId: string, kit: BodyKitStyle) => {
            raceAudio.playClick();
            setProgress((prev) => purchaseBodyKit(prev, carId, kit) ?? prev);
          }}
          onUpgradeCar={(carId: string, key: UpgradeKey) => {
            raceAudio.playClick();
            setProgress((prev) => purchaseUpgrade(prev, carId, key) ?? prev);
          }}
          onRepairCar={(carId: string) => {
            raceAudio.playRepair();
            setProgress((prev) => repairCar(prev, carId) ?? prev);
          }}
          onBack={() => {
            raceAudio.playClick();
            setScreenState('title');
          }}
          onStartRace={() => startRace()}
        />
      )}

      {/* Main Menu Sub-Modals */}
      <MenuModals
        modal={activeModal}
        progress={progress}
        selectedTrackId={selectedTrackId}
        selectedMode={selectedMode}
        selectedBossId={selectedBossId}
        onClose={() => {
          raceAudio.playClick();
          setActiveModal(null);
        }}
        onSelectTrack={(id) => {
          raceAudio.playClick();
          setSelectedTrackId(id);
        }}
        onLaunchTrack={(id) => startRace({ trackId: id })}
        onSelectMode={(mode) => {
          raceAudio.playClick();
          setSelectedMode(mode);
          if (mode === 'boss') {
            const b = BOSSES_CATALOG.find((x) => x.id === selectedBossId) ?? BOSSES_CATALOG[0];
            setSelectedBossId(b.id);
            setSelectedTrackId(b.trackId);
          }
          setActiveModal(null);
        }}
        onLaunchMode={(mode) => {
          if (mode === 'boss') {
            const b = BOSSES_CATALOG.find((x) => x.id === selectedBossId) ?? BOSSES_CATALOG[0];
            startRace({ mode, bossId: b.id, trackId: b.trackId });
          } else {
            startRace({ mode });
          }
        }}
        onChallengeBoss={(bossId, trackId) =>
          startRace({ mode: 'boss', bossId, trackId })
        }
        onClaimDaily={() => {
          raceAudio.playClick();
          const todayIso = new Date().toISOString().slice(0, 10);
          setProgress((prev) => claimDailyReward(prev, todayIso) ?? prev);
        }}
        onClaimAchievement={(id) => {
          raceAudio.playClick();
          setProgress((prev) => claimAchievement(prev, id) ?? prev);
        }}
        onClaimMission={(id) => {
          raceAudio.playClick();
          setProgress((prev) => claimMission(prev, id) ?? prev);
        }}
        onBuyBundle={(bundleId) => {
          raceAudio.playClick();
          setProgress((prev) => purchaseShopBundle(prev, bundleId) ?? prev);
        }}
        onSelectSponsor={(sponsorId) => {
          raceAudio.playClick();
          setProgress((prev) => ({ ...prev, activeSponsorId: sponsorId }));
        }}
        onUpdateSettings={updateSettings}
        onUpdateDriverName={(name) =>
          setProgress((prev) => ({ ...prev, driverName: name }))
        }
        onResetProgress={() => {
          raceAudio.playClick();
          setProgress(createInitialProgress());
        }}
      />
    </main>
  );
}
