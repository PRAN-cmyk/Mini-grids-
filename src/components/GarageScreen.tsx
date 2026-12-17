import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Gauge,
  Lock,
  Paintbrush,
  Play,
  ShieldAlert,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  BODY_KIT_OPTIONS,
  CARS_CATALOG,
  DECAL_OPTIONS,
  EXHAUST_OPTIONS,
  INTERIOR_COLORS,
  PAINT_COLORS,
  PAINT_FINISHES,
  RIM_OPTIONS,
  SPOILER_OPTIONS,
  TIRE_OPTIONS,
  UNDERGLOW_OPTIONS,
} from '../data/catalog';
import {
  computeCarStats,
  getCarCustomization,
  getCarDamagePct,
  getCarUpgrades,
  getRepairCost,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
} from '../game/progression';
import { GaragePreviewCanvas } from '../three/GaragePreviewCanvas';
import {
  BodyKitStyle,
  CarCategory,
  CarCustomization,
  PlayerProgress,
  UpgradeKey,
} from '../types/game';
import { CoinIcon, DiamondIcon } from './GameLogo';

interface GarageScreenProps {
  progress: PlayerProgress;
  onSelectCar: (carId: string) => void;
  onPurchaseCar: (carId: string) => void;
  onUpdateCustomization: (carId: string, patch: Partial<CarCustomization>) => void;
  onPurchaseBodyKit: (carId: string, bodyKit: BodyKitStyle) => void;
  onUpgradeCar: (carId: string, key: UpgradeKey) => void;
  onRepairCar: (carId: string) => void;
  onBack: () => void;
  onStartRace: () => void;
}

type GarageTab = 'upgrades' | 'customize' | 'repair';

const CATEGORIES: Array<'ALL' | CarCategory> = [
  'ALL',
  'SPORTS',
  'SUPER',
  'HYPER',
  'MUSCLE',
  'DRIFT',
  'LUXURY',
  'RACING',
  'OFFROAD',
];

const UPGRADE_META: Array<{ key: UpgradeKey; label: string; desc: string; icon: React.ReactNode }> = [
  { key: 'engine', label: 'Engine Block', desc: '+Speed & Torque', icon: <Wrench className="w-3.5 h-3.5 text-amber-400" /> },
  { key: 'turbo', label: 'Twin Turbo', desc: '+Boost & Top End', icon: <Zap className="w-3.5 h-3.5 text-cyan-400" /> },
  { key: 'transmission', label: 'Gearbox', desc: '+Shift & Pull', icon: <Gauge className="w-3.5 h-3.5 text-indigo-400" /> },
  { key: 'suspension', label: 'Suspension', desc: '+Drift & Stability', icon: <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> },
  { key: 'brakes', label: 'Carbon Brakes', desc: '+Stopping Power', icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> },
  { key: 'tires', label: 'Track Tires', desc: '+Corner Grip', icon: <Sparkles className="w-3.5 h-3.5 text-lime-400" /> },
  { key: 'nitro', label: 'Nitro System', desc: '+Capacity & Surge', icon: <Zap className="w-3.5 h-3.5 text-pink-400" /> },
  { key: 'aero', label: 'Active Aero', desc: '+Downforce', icon: <Gauge className="w-3.5 h-3.5 text-sky-400" /> },
];

export const GarageScreen: React.FC<GarageScreenProps> = ({
  progress,
  onSelectCar,
  onPurchaseCar,
  onUpdateCustomization,
  onPurchaseBodyKit,
  onUpgradeCar,
  onRepairCar,
  onBack,
  onStartRace,
}) => {
  const [inspectCarId, setInspectCarId] = useState<string>(progress.selectedCarId);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CarCategory>('ALL');
  const [activeTab, setActiveTab] = useState<GarageTab>('upgrades');

  const car = CARS_CATALOG.find((c) => c.id === inspectCarId) ?? CARS_CATALOG[0];
  const isOwned = progress.ownedCarIds.includes(car.id);
  const isSelected = progress.selectedCarId === car.id;
  const upgrades = getCarUpgrades(progress, car.id);
  const customization = getCarCustomization(progress, car.id);
  const damagePct = getCarDamagePct(progress, car.id);
  const computed = computeCarStats(car, upgrades, customization, damagePct);
  const repairCost = getRepairCost(car, damagePct);

  const filteredCars = useMemo(() => {
    if (categoryFilter === 'ALL') return CARS_CATALOG;
    return CARS_CATALOG.filter((c) => c.category === categoryFilter);
  }, [categoryFilter]);

  const canAffordCar =
    progress.coins >= car.priceCoins && progress.diamonds >= car.priceDiamonds;

  return (
    <div className="fixed inset-0 z-30 bg-[#05070e] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-2.5 border-b border-slate-800 bg-[#070c18]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            MENU
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-black italic tracking-wider text-white uppercase">
              CUSTOM GARAGE
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              20 Original Machines · 8 Categories · Full Tuning & Visual Studio
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 bg-slate-900 border border-slate-700 rounded px-3 py-1.5">
            <CoinIcon className="w-4 h-4" />
            <span className="font-black text-sm text-amber-300 tabular-nums">
              {progress.coins.toLocaleString()}
            </span>
            <span className="text-slate-600">|</span>
            <DiamondIcon className="w-4 h-4" />
            <span className="font-black text-sm text-sky-300 tabular-nums">
              {progress.diamonds.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={onStartRace}
            className="px-4 py-2 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black italic text-xs tracking-wider uppercase flex items-center gap-1.5"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            RACE
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3.5 p-3.5 sm:p-4 overflow-y-auto">
        {/* Left: 3D Showroom + Quick Paint Bar */}
        <div className="lg:col-span-7 flex flex-col gap-3 min-h-[270px] sm:min-h-[350px]">
          <div className="relative flex-1 min-h-[250px] rounded-lg border border-slate-800 overflow-hidden">
            <GaragePreviewCanvas
              carId={car.id}
              carColor={customization.paintHex}
              customization={customization}
              damagePct={damagePct}
            />

            {/* Car Title Overlay inside Showroom */}
            <div className="absolute top-3 left-3 pointer-events-none bg-[#070c18]/90 border border-slate-700/80 rounded px-3 py-2 max-w-sm">
              <div className="text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
                {car.manufacturer} · {car.category} · {car.drivetrain} · {car.massKg} KG
              </div>
              <div className="text-xl sm:text-2xl font-black italic text-white leading-tight">
                {car.name}
              </div>
              <div className="text-xs text-slate-300 mt-0.5">{car.description}</div>
            </div>

            {damagePct > 0 && (
              <div className="absolute top-3 right-3 pointer-events-none bg-rose-950/90 border border-rose-500/70 rounded px-2.5 py-1 text-[11px] font-black text-rose-200 tabular-nums">
                WEAR {damagePct}%
              </div>
            )}
          </div>

          {/* Paint Swatches & Finish */}
          <div className="bg-[#070c18] border border-slate-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Paintbrush className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-extrabold tracking-widest text-slate-300 uppercase">
                PAINT
              </span>
              <div className="flex flex-wrap items-center gap-1.5 ml-1">
                {PAINT_COLORS.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={`Paint ${swatch.name}`}
                    onClick={() => onUpdateCustomization(car.id, { paintHex: swatch.hex })}
                    className={`w-6 h-6 rounded-sm border-2 transition-transform ${
                      customization.paintHex.toLowerCase() === swatch.hex.toLowerCase()
                        ? 'border-white scale-110'
                        : 'border-slate-700 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {PAINT_FINISHES.map((fin) => (
                <button
                  key={fin.id}
                  type="button"
                  onClick={() => onUpdateCustomization(car.id, { paintFinish: fin.id })}
                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase border ${
                    customization.paintFinish === fin.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {fin.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Specs + Tabs (Upgrades / Customize / Repair) + Buy/Select */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Compact Performance Bars */}
          <div className="bg-[#070c18] border border-slate-800 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black tracking-widest text-slate-300 uppercase">
                TELEMETRY SPECS
              </h2>
              <span className="text-xs font-bold text-cyan-300 tabular-nums">
                {computed.topSpeedKmh} KM/H MAX
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {[
                { label: 'Top Speed', val: computed.topSpeedKmh, max: 585, display: `${computed.topSpeedKmh} km/h`, color: 'bg-cyan-400' },
                { label: 'Acceleration', val: computed.accelerationMs2, max: 85, display: `${computed.accelerationMs2.toFixed(1)} m/s²`, color: 'bg-amber-400' },
                { label: 'Nitro Surge', val: (computed.nitroMultiplier - 1) * 100, max: 60, display: `+${Math.round((computed.nitroMultiplier - 1) * 100)}%`, color: 'bg-pink-500' },
                { label: 'Handling / Grip', val: computed.handlingRating, max: 10, display: `${computed.handlingRating.toFixed(1)} / 10`, color: 'bg-emerald-400' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-400 font-semibold">{stat.label}</span>
                    <span className="text-slate-100 font-bold tabular-nums">{stat.display}</span>
                  </div>
                  <div className="h-1.5 bg-slate-900 rounded-xs overflow-hidden">
                    <div
                      className={`h-full ${stat.color} transition-all duration-200`}
                      style={{ width: `${Math.min(100, Math.round((stat.val / stat.max) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#070c18] border border-slate-800 rounded-lg p-1.5">
            {([
              { id: 'upgrades', label: 'UPGRADES (8)' },
              { id: 'customize', label: 'CUSTOMIZE' },
              { id: 'repair', label: `REPAIR${damagePct > 0 ? ` (${damagePct}%)` : ''}` },
            ] as Array<{ id: GarageTab; label: string }>).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 rounded text-[11px] font-black tracking-wider uppercase transition-colors ${
                  activeTab === tab.id
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Body */}
          <div className="flex-1 bg-[#070c18] border border-slate-800 rounded-lg p-3.5 overflow-y-auto max-h-[300px] lg:max-h-[340px]">
            {activeTab === 'upgrades' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {UPGRADE_META.map((u) => {
                  const lvl = upgrades[u.key];
                  const maxed = lvl >= MAX_UPGRADE_LEVEL;
                  const cost = getUpgradeCost(car, u.key, lvl);
                  const canUpgrade = isOwned && !maxed && progress.coins >= cost;

                  return (
                    <div
                      key={u.key}
                      className="bg-slate-900/90 border border-slate-800 rounded p-2 flex flex-col justify-between gap-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-100 flex items-center gap-1.5">
                          {u.icon} {u.label}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                          LV {lvl}/{MAX_UPGRADE_LEVEL}
                        </span>
                      </div>

                      <div className="flex gap-1">
                        {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1 flex-1 rounded-xs ${
                              idx < lvl ? 'bg-cyan-400' : 'bg-slate-800'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => onUpgradeCar(car.id, u.key)}
                        className={`w-full py-1 rounded text-[10px] font-extrabold uppercase tracking-wider transition-colors ${
                          !isOwned
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : maxed
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-700/50 cursor-default'
                              : canUpgrade
                                ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {!isOwned ? 'OWN CAR FIRST' : maxed ? 'MAXED' : `${u.desc} · ${cost.toLocaleString()}C`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'customize' && (
              <div className="space-y-3 text-xs">
                {/* Body Kit */}
                <div>
                  <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-1.5">
                    BODY KIT AERO
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BODY_KIT_OPTIONS.map((kit) => {
                      const active = customization.bodyKit === kit.id;
                      const unlockedList = progress.ownedBodyKits?.[car.id] ?? ['stock'];
                      const kitUnlocked = kit.costCoins === 0 || unlockedList.includes(kit.id);
                      const canClick =
                        !active &&
                        (kit.costCoins === 0 || (isOwned && (kitUnlocked || progress.coins >= kit.costCoins)));
                      return (
                        <button
                          key={kit.id}
                          type="button"
                          disabled={!canClick}
                          onClick={() => {
                            if (kit.costCoins === 0) {
                              onUpdateCustomization(car.id, { bodyKit: kit.id });
                            } else {
                              onPurchaseBodyKit(car.id, kit.id);
                            }
                          }}
                          className={`p-2 rounded border text-left ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : canClick
                                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                                : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <div className="font-bold text-[11px] leading-tight">{kit.label}</div>
                          <div className="text-[10px] text-amber-300 font-bold mt-0.5">
                            {active
                              ? 'INSTALLED'
                              : !isOwned && kit.costCoins > 0
                                ? 'OWN CAR'
                                : kitUnlocked
                                  ? 'OWNED'
                                  : `${kit.costCoins} C`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Spoiler & Rims */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-1.5">
                      SPOILER WING
                    </div>
                    <div className="space-y-1">
                      {SPOILER_OPTIONS.map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => onUpdateCustomization(car.id, { spoiler: sp.id })}
                          className={`w-full px-2.5 py-1.5 rounded border flex justify-between items-center text-[11px] font-bold ${
                            customization.spoiler === sp.id
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span>{sp.label}</span>
                          <span className="text-[10px] text-cyan-300">{sp.downforceBonus}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-1.5">
                      ALLOY RIMS
                    </div>
                    <div className="space-y-1">
                      {RIM_OPTIONS.map((rm) => (
                        <button
                          key={rm.id}
                          type="button"
                          onClick={() => onUpdateCustomization(car.id, { rimStyle: rm.id })}
                          className={`w-full px-2.5 py-1.5 rounded border text-left text-[11px] font-bold ${
                            customization.rimStyle === rm.id
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          {rm.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tires & Decal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-1.5">
                      TIRE COMPOUND
                    </div>
                    <div className="space-y-1">
                      {TIRE_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onUpdateCustomization(car.id, { tireCompound: t.id })}
                          className={`w-full px-2.5 py-1.5 rounded border flex justify-between items-center text-[11px] font-bold ${
                            customization.tireCompound === t.id
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span>{t.label}</span>
                          <span className="text-[9px] text-emerald-300">{t.gripNote}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-1.5">
                      DECAL LIVERY
                    </div>
                    <div className="space-y-1">
                      {DECAL_OPTIONS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onUpdateCustomization(car.id, { decal: d.id })}
                          className={`w-full px-2.5 py-1.5 rounded border text-left text-[11px] font-bold ${
                            customization.decal === d.id
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Exhaust & Underglow & Tint */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-1.5">
                      EXHAUST & TINT
                    </div>
                    <div className="flex gap-1 mb-2">
                      {EXHAUST_OPTIONS.map((ex) => (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => onUpdateCustomization(car.id, { exhaustStyle: ex.id })}
                          className={`flex-1 py-1 rounded border text-[10px] font-bold ${
                            customization.exhaustStyle === ex.id
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          {ex.label.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-1">
                      {[0.25, 0.45, 0.65, 0.85].map((tint) => (
                        <button
                          key={tint}
                          type="button"
                          onClick={() => onUpdateCustomization(car.id, { windowTint: tint })}
                          className={`flex-1 py-1 rounded border text-[10px] font-bold tabular-nums ${
                            Math.abs(customization.windowTint - tint) < 0.05
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {Math.round(tint * 100)}% TINT
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-1.5">
                      NEON UNDERGLOW & INTERIOR
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {UNDERGLOW_OPTIONS.map((ug) => (
                        <button
                          key={ug.hex}
                          type="button"
                          aria-label={`Underglow ${ug.label}`}
                          onClick={() => onUpdateCustomization(car.id, { underglowHex: ug.hex })}
                          className={`px-2 py-1 rounded border text-[10px] font-bold ${
                            customization.underglowHex === ug.hex
                              ? 'border-white text-white bg-slate-800'
                              : 'border-slate-700 text-slate-400 bg-slate-900'
                          }`}
                        >
                          {ug.hex === 'none' ? 'OFF' : (
                            <span className="inline-block w-3 h-3 rounded-xs align-middle" style={{ backgroundColor: ug.hex }} />
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      {INTERIOR_COLORS.map((ic) => (
                        <button
                          key={ic.hex}
                          type="button"
                          title={ic.label}
                          onClick={() => onUpdateCustomization(car.id, { interiorColor: ic.hex })}
                          className={`flex-1 py-1 rounded border text-[10px] font-bold flex items-center justify-center gap-1 ${
                            customization.interiorColor === ic.hex
                              ? 'border-white text-white bg-slate-800'
                              : 'border-slate-800 text-slate-400 bg-slate-900'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: ic.hex }} />
                          {ic.label.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'repair' && (
              <div className="space-y-4 py-1">
                <div className="bg-slate-900 border border-slate-800 rounded p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-300 uppercase">CHASSIS & DRIVETRAIN INTEGRITY</span>
                    <span
                      className={`tabular-nums font-black ${
                        damagePct === 0
                          ? 'text-emerald-400'
                          : damagePct < 45
                            ? 'text-amber-300'
                            : 'text-rose-400'
                      }`}
                    >
                      {100 - damagePct}% HEALTH
                    </span>
                  </div>
                  <div className="h-3 bg-slate-950 rounded-xs overflow-hidden border border-slate-800">
                    <div
                      className={`h-full transition-all ${
                        damagePct === 0
                          ? 'bg-emerald-400'
                          : damagePct < 45
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${100 - damagePct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400">
                    {damagePct === 0
                      ? 'Your vehicle is in showroom condition with 100% factory output.'
                      : `Accumulated street impact damage (${damagePct}%) reduces top speed, acceleration, and cornering grip by up to ${Math.round((damagePct / 100) * 16)}%. You can also drive through glowing green Gas & Repair Stations during events.`}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!isOwned || damagePct === 0 || progress.coins < repairCost}
                  onClick={() => onRepairCar(car.id)}
                  className={`w-full py-3 rounded font-black uppercase tracking-wider text-xs ${
                    !isOwned || damagePct === 0
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : progress.coins >= repairCost
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                        : 'bg-slate-800 text-rose-300 border border-rose-700/60 cursor-not-allowed'
                  }`}
                >
                  {!isOwned
                    ? 'OWN CAR FIRST'
                    : damagePct === 0
                      ? 'NO REPAIRS NEEDED'
                      : `FULL PIT RESTORATION · ${repairCost.toLocaleString()} COINS`}
                </button>
              </div>
            )}
          </div>

          {/* Purchase / Select Primary Button */}
          <div>
            {isOwned ? (
              <button
                type="button"
                onClick={() => onSelectCar(car.id)}
                className={`w-full py-3 rounded-md font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-colors ${
                  isSelected
                    ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-300'
                    : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                }`}
              >
                <Check className="w-5 h-5" />
                {isSelected ? 'EQUIPPED FOR RACE' : 'SELECT THIS CAR'}
              </button>
            ) : (
              <button
                type="button"
                disabled={!canAffordCar}
                onClick={() => onPurchaseCar(car.id)}
                className={`w-full py-3 rounded-md font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-colors ${
                  canAffordCar
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Lock className="w-4 h-4" />
                BUY FOR {car.priceCoins.toLocaleString()} COINS
                {car.priceDiamonds > 0 ? ` + ${car.priceDiamonds} DIAMONDS` : ''}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter + 20-Car Selector Carousel */}
      <div className="border-t border-slate-800 bg-[#070c18] px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded text-[10px] font-black tracking-wider uppercase shrink-0 border ${
                  categoryFilter === cat
                    ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-bold text-slate-400 shrink-0 tabular-nums">
            SHOWING {filteredCars.length} / {CARS_CATALOG.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {filteredCars.map((item) => {
            const owned = progress.ownedCarIds.includes(item.id);
            const active = inspectCarId === item.id;
            const equipped = progress.selectedCarId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setInspectCarId(item.id)}
                className={`shrink-0 w-44 text-left p-2.5 rounded-md border transition-colors ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-400'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                  <span className="text-slate-400">{item.category}</span>
                  {equipped ? (
                    <span className="text-emerald-400">EQUIPPED</span>
                  ) : owned ? (
                    <span className="text-cyan-300">OWNED</span>
                  ) : (
                    <span className="text-amber-400 tabular-nums">
                      {item.priceCoins.toLocaleString()}C
                    </span>
                  )}
                </div>
                <div className="text-sm font-black text-white truncate mt-0.5">{item.name}</div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {item.baseStats.topSpeedKmh} km/h · {item.drivetrain}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
