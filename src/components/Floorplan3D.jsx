export default function Floorplan3D({ floorplan, startRoomId, endRoomId, activeRoute = [], onSelectRoom }) {
  return (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 text-neutral-700">
      <div className="px-4 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">3D Architectural Slot</p>
        <p className="mt-1 text-base font-semibold text-neutral-900">{floorplan?.name || 'No Map Loaded'}</p>
        <p className="mt-1 text-xs text-neutral-600">
          Rooms: {floorplan?.rooms?.length || 0} · Route waypoints: {activeRoute.length}
        </p>
      </div>
    </div>
  )
}
