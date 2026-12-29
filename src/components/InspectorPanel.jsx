import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpDown,
  Compass,
  Download,
  Navigation,
  RefreshCw,
  Volume2,
} from 'lucide-react';
import { ROOM_TYPE_META } from '../data/sampleFloorplans';
import GlidingTab from './interactions/GlidingTab';
import ElasticPull from './interactions/ElasticPull';
import SkeletonHandoff from './interactions/SkeletonHandoff';
import LiquidHeart from './interactions/LiquidHeart';
import HoldToDelete from './interactions/HoldToDelete';
import ToggleSquash from './interactions/ToggleSquash';
import ButtonToProgress from './interactions/ButtonToProgress';

export default function InspectorPanel({
  activePlan,
  panelTab,
  setPanelTab,
  dark,
  isSwitching,
  selectedRoom,
  startRoomId,
  endRoomId,
  setStartRoomId,
  setEndRoomId,
  distanceMeters,
  roomPath,
  instructions,
  favorites,
  favoriteCount,
  soundEnabled,
  setSoundEnabled,
  onSelectRoom,
  onToggleFavorite,
  onRefreshWorkspace,
  onClearRoute,
  onClearFavorites,
  onSpeakInstructions,
  onExportSvg,
}) {
  const sideTabs = [
    { id: 'explore', label: 'Explore', icon: Compass, count: activePlan?.rooms?.length || 0 },
    { id: 'route', label: 'Route', icon: Navigation },
    { id: 'directions', label: 'Directions', icon: Volume2, count: instructions.length },
  ];

  return (
    <aside
      className={`lg:col-span-4 border flex flex-col overflow-hidden ${
        dark ? 'tactile-shell' : 'arch-card-elevated'
      }`}
    >
      <div
        className={`p-3 border-b ${
          dark ? 'border-[#38BDF8]/40 bg-[#0F172A]' : 'border-[#141B2D] bg-[#F8F6F0]'
        }`}
      >
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base leading-tight truncate">
              {activePlan.name}
            </h2>
            <div
              className={`text-[11px] font-mono mt-0.5 ${
                dark ? 'text-[#38BDF8]' : 'text-[#475569]'
              }`}
            >
              {activePlan.subtitle} · {favoriteCount} pinned
            </div>
          </div>
          <span
            className={`px-2 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${
              dark
                ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                : 'bg-[#10B981]/15 text-[#065F46] border-[#10B981]'
            }`}
          >
            ~{distanceMeters}m
          </span>
        </div>

        <GlidingTab
          tabs={sideTabs}
          activeId={panelTab}
          onChange={setPanelTab}
          layoutId="side-panel-pill"
          ariaLabel="Inspector panel tabs"
          dark={dark}
          className="w-full"
        />
      </div>

      <div className="flex-1 p-3 flex flex-col gap-3">
        {selectedRoom && (
          <div
            className={`p-2.5 border flex items-center justify-between gap-2 text-xs ${
              dark ? 'bg-[#0F172A] border-[#E5F34A]' : 'bg-[#E5F34A]/40 border-[#141B2D]'
            }`}
          >
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase opacity-75">Selected Zone</div>
              <div className="font-bold truncate">{selectedRoom.name}</div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setStartRoomId(selectedRoom.id)}
                className="px-2 py-1 text-[10px] font-mono font-bold bg-[#10B981] text-[#070B14] border border-[#141B2D] cursor-pointer"
              >
                Start
              </button>
              <button
                type="button"
                onClick={() => setEndRoomId(selectedRoom.id)}
                className="px-2 py-1 text-[10px] font-mono font-bold bg-[#F59E0B] text-[#070B14] border border-[#141B2D] cursor-pointer"
              >
                Dest
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {panelTab === 'explore' && (
            <motion.div
              key="tab-explore"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="flex-1 flex flex-col"
            >
              <div
                className={`text-[10px] font-mono uppercase tracking-wider mb-1.5 flex items-center justify-between ${
                  dark ? 'text-[#94A3B8]' : 'text-[#475569]'
                }`}
              >
                <span>Pull list down to refresh</span>
                <button
                  type="button"
                  onClick={onRefreshWorkspace}
                  className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Reset
                </button>
              </div>

              <ElasticPull onRefresh={onRefreshWorkspace} dark={dark} className="flex-1">
                <SkeletonHandoff loading={isSwitching} variant="list" dark={dark}>
                  <div className="flex flex-col gap-1.5 pb-1">
                    {activePlan.rooms.map((room) => {
                      const meta = ROOM_TYPE_META[room.type] || ROOM_TYPE_META.room;
                      const isStart = room.id === startRoomId;
                      const isEnd = room.id === endRoomId;
                      const isSel = selectedRoom?.id === room.id;
                      const isFav = Boolean(favorites[room.id]);

                      return (
                        <div
                          key={room.id}
                          onClick={() => onSelectRoom(room)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectRoom(room);
                            }
                          }}
                          className={`p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            dark
                              ? isSel
                                ? 'bg-[#0F172A] border-[#E5F34A]'
                                : 'bg-[#0F172A]/60 border-[#38BDF8]/30 hover:border-[#38BDF8]'
                              : isSel
                                ? 'bg-[#EFF6FF] border-[#2563EB] shadow-[2px_2px_0_#141B2D]'
                                : 'bg-white border-[#141B2D]/25 hover:border-[#141B2D]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-3 h-3 border border-black/30 shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate flex items-center gap-1.5">
                                <span>{room.name}</span>
                                {isStart && (
                                  <span className="text-[9px] font-mono px-1 bg-[#10B981] text-[#070B14]">
                                    START
                                  </span>
                                )}
                                {isEnd && (
                                  <span className="text-[9px] font-mono px-1 bg-[#F59E0B] text-[#070B14]">
                                    DEST
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] font-mono opacity-65">
                                {meta.label} · ({room.x},{room.y})
                              </div>
                            </div>
                          </div>

                          <LiquidHeart
                            active={isFav}
                            count={isFav ? 1 : 0}
                            onToggle={() => onToggleFavorite(room.id)}
                            ariaLabel={
                              isFav
                                ? `Remove ${room.name} from pinned zones`
                                : `Pin ${room.name} to favorites`
                            }
                            dark={dark}
                          />
                        </div>
                      );
                    })}
                  </div>
                </SkeletonHandoff>
              </ElasticPull>
            </motion.div>
          )}

          {panelTab === 'route' && (
            <motion.div
              key="tab-route"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-3"
            >
              <label className="block">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                  Start Zone
                </span>
                <select
                  value={startRoomId}
                  onChange={(e) => setStartRoomId(e.target.value)}
                  className={`w-full border px-2.5 py-2 text-xs font-mono cursor-pointer ${
                    dark
                      ? 'bg-[#0F172A] border-[#38BDF8] text-white'
                      : 'bg-white border-[#141B2D] text-[#141B2D]'
                  }`}
                >
                  <option value="">— Select Start —</option>
                  {activePlan.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({ROOM_TYPE_META[r.type]?.label || r.type})
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const s = startRoomId;
                    setStartRoomId(endRoomId);
                    setEndRoomId(s);
                  }}
                  className={`arch-btn inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-mono font-bold cursor-pointer ${
                    dark
                      ? 'bg-[#0F172A] text-[#E5F34A] border-[#E5F34A]'
                      : 'bg-[#F8F6F0] text-[#141B2D] border-[#141B2D]'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" /> Swap Start / Dest
                </button>
              </div>

              <label className="block">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  Destination Zone
                </span>
                <select
                  value={endRoomId}
                  onChange={(e) => setEndRoomId(e.target.value)}
                  className={`w-full border px-2.5 py-2 text-xs font-mono cursor-pointer ${
                    dark
                      ? 'bg-[#0F172A] border-[#38BDF8] text-white'
                      : 'bg-white border-[#141B2D] text-[#141B2D]'
                  }`}
                >
                  <option value="">— Select Destination —</option>
                  {activePlan.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({ROOM_TYPE_META[r.type]?.label || r.type})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div
                  className={`p-2 border text-center ${
                    dark ? 'bg-[#0F172A] border-[#38BDF8]/40' : 'bg-[#F8F6F0] border-[#141B2D]/30'
                  }`}
                >
                  <div className="font-display font-bold text-lg">~{distanceMeters}m</div>
                  <div className="text-[9px] font-mono uppercase opacity-70">Distance</div>
                </div>
                <div
                  className={`p-2 border text-center ${
                    dark ? 'bg-[#0F172A] border-[#38BDF8]/40' : 'bg-[#F8F6F0] border-[#141B2D]/30'
                  }`}
                >
                  <div className="font-display font-bold text-lg">{roomPath.length}</div>
                  <div className="text-[9px] font-mono uppercase opacity-70">Zones</div>
                </div>
                <div
                  className={`p-2 border text-center ${
                    dark ? 'bg-[#0F172A] border-[#38BDF8]/40' : 'bg-[#F8F6F0] border-[#141B2D]/30'
                  }`}
                >
                  <div className="font-display font-bold text-lg">{favoriteCount}</div>
                  <div className="text-[9px] font-mono uppercase opacity-70">Pinned</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <HoldToDelete
                  label="Clear Route"
                  onConfirm={onClearRoute}
                  disabled={!startRoomId && !endRoomId}
                  compact
                />
                <HoldToDelete
                  label="Clear Pins"
                  onConfirm={onClearFavorites}
                  disabled={Object.keys(favorites).length === 0}
                  compact
                />
              </div>
            </motion.div>
          )}

          {panelTab === 'directions' && (
            <motion.div
              key="tab-directions"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <ToggleSquash
                  checked={soundEnabled}
                  onChange={setSoundEnabled}
                  labelLeft="Mute"
                  labelRight="Voice"
                  ariaLabel="Toggle audio and speech output"
                  compact
                  darkTrack={dark}
                />
                <button
                  type="button"
                  onClick={onSpeakInstructions}
                  className={`arch-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-bold cursor-pointer ${
                    dark
                      ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                      : 'bg-[#141B2D] text-[#E5F34A] border-[#141B2D]'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" /> Read Aloud
                </button>
              </div>

              {instructions.length === 0 ? (
                <div
                  className={`p-4 border text-xs font-mono text-center opacity-75 ${
                    dark ? 'border-[#38BDF8]/30' : 'border-[#141B2D]/25'
                  }`}
                >
                  Pick a Start and Destination zone in the Route tab to generate landmark directions.
                </div>
              ) : (
                <ol className="flex flex-col gap-2 max-h-[290px] overflow-y-auto arch-scroll pr-1">
                  {instructions.map((step, i) => (
                    <li
                      key={i}
                      className={`p-2.5 border text-xs leading-relaxed flex gap-2.5 ${
                        dark ? 'bg-[#0F172A] border-[#38BDF8]/35' : 'bg-white border-[#141B2D]/25'
                      }`}
                    >
                      <span
                        className={`font-mono font-bold text-[10px] w-5 h-5 shrink-0 flex items-center justify-center border ${
                          dark
                            ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                            : 'bg-[#141B2D] text-[#E5F34A] border-[#141B2D]'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className={`pt-2.5 mt-auto border-t flex items-center justify-between gap-2 ${
            dark ? 'border-[#38BDF8]/35' : 'border-[#141B2D]/20'
          }`}
        >
          <ButtonToProgress
            idleLabel="Export Raised-Line Braille SVG"
            workingLabel="Generating SVG"
            doneLabel="Braille SVG Saved!"
            icon={Download}
            onAction={onExportSvg}
            variant={dark ? 'lime' : 'primary'}
            className="w-full"
          />
        </div>
      </div>
    </aside>
  );
}