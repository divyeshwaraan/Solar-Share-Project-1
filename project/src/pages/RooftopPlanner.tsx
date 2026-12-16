import { useMemo, useState, type ChangeEvent } from 'react';
import { Camera, ChevronDown, ImagePlus, Minus, Move3D, Plus, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { Card, PageHeader, StatCard } from '@/components/ui';
import { calculateSolar } from '@/lib/calculator';
import { inr, kwh, num } from '@/lib/format';
import { useApartmentData, useStore } from '@/lib/store';
import { useToast } from '@/components/Toast';

type Obstacle = { id: number; name: string; x: number; y: number; length: number; width: number; height: number };
type Panel = { x: number; y: number; length: number; width: number };

const intersects = (a: { x: number; y: number; length: number; width: number }, b: typeof a) =>
  a.x < b.x + b.length && a.x + a.length > b.x && a.y < b.y + b.width && a.y + a.width > b.y;

function placePanels(length: number, width: number, panelLength: number, panelWidth: number, gap: number, obstacles: Obstacle[]) {
  const panels: Panel[] = [];
  const margin = 0.5;
  const aisleWidth = 0.8;
  const aisleY = width / 2 - aisleWidth / 2;
  for (let y = margin; y + panelWidth <= width - margin + 1e-6; y += panelWidth + gap) {
    for (let x = margin; x + panelLength <= length - margin + 1e-6; x += panelLength + gap) {
      const candidate = { x, y, length: panelLength, width: panelWidth };
      if (candidate.y < aisleY + aisleWidth && candidate.y + candidate.width > aisleY) continue;
      if (obstacles.some((o) => intersects(candidate, o))) continue;
      panels.push(candidate);
    }
  }
  return panels;
}

export default function RooftopPlanner() {
  const { project, apartment } = useApartmentData();
  const { user, updateState } = useStore();
  const toast = useToast();
  const [length, setLength] = useState(30);
  const [width, setWidth] = useState(18);
  const [panelLength, setPanelLength] = useState(2.1);
  const [panelWidth, setPanelWidth] = useState(1.1);
  const [gap, setGap] = useState(0.1);
  const [panelWattage, setPanelWattage] = useState(project?.panelWattage ?? 550);
  const [costPerKw, setCostPerKw] = useState(project?.costPerKw ?? 60000);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const roofArea = Math.max(0, length * width);
  const panels = useMemo(() => placePanels(length, width, panelLength, panelWidth, gap, obstacles), [length, width, panelLength, panelWidth, gap, obstacles]);
  const occupiedArea = panels.length * panelLength * panelWidth;
  const usableArea = Math.max(0, roofArea - obstacles.reduce((sum, o) => sum + o.length * o.width, 0) - Math.max(0, length - 1) * 0.8);
  const result = panels.length && panelWattage > 0 && costPerKw > 0
    ? calculateSolar({ rooftopArea: roofArea, usableArea, panelWattage, costPerKw, panelCount: panels.length })
    : null;

  const handleImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setImageError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) { setImageError('Choose an image file.'); return; }
    if (file.size > 8 * 1024 * 1024) { setImageError('Choose an image smaller than 8 MB.'); return; }
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(URL.createObjectURL(file));
  };

  const addObstacle = (name: string) => {
    const isTank = name === 'Water tank';
    const obstacleLength = Math.min(isTank ? 2.5 : 4, length);
    const obstacleWidth = Math.min(isTank ? 2 : 3, width);
    const candidates = [
      { x: 0, y: 0 },
      { x: length - obstacleLength, y: 0 },
      { x: 0, y: width - obstacleWidth },
      { x: length - obstacleLength, y: width - obstacleWidth },
    ];
    const position = candidates.find((candidate) => !obstacles.some((obstacle) => intersects({ ...candidate, length: obstacleLength, width: obstacleWidth }, obstacle)))
      ?? { x: Math.max(0, (length - obstacleLength) / 2), y: Math.max(0, (width - obstacleWidth) / 2) };
    setObstacles((current) => [...current, {
      id: Date.now(), name,
      ...position,
      length: obstacleLength, width: obstacleWidth, height: isTank ? 1.8 : 3,
    }]);
  };

  const updateObstacle = (id: number, field: keyof Omit<Obstacle, 'id' | 'name'>, value: number) =>
    setObstacles((current) => current.map((o) => {
      if (o.id !== id) return o;
      const next = { ...o, [field]: value };
      next.length = Math.min(Math.max(0.1, next.length), length);
      next.width = Math.min(Math.max(0.1, next.width), width);
      next.x = Math.min(Math.max(0, next.x), length - next.length);
      next.y = Math.min(Math.max(0, next.y), width - next.width);
      return next;
    }));

  const changeRoofLength = (value: number) => {
    setLength(value);
    setObstacles((current) => current.map((o) => {
      const obstacleLength = Math.min(o.length, value);
      return { ...o, length: obstacleLength, x: Math.min(o.x, value - obstacleLength) };
    }));
  };

  const changeRoofWidth = (value: number) => {
    setWidth(value);
    setObstacles((current) => current.map((o) => {
      const obstacleWidth = Math.min(o.width, value);
      return { ...o, width: obstacleWidth, y: Math.min(o.y, value - obstacleWidth) };
    }));
  };

  const saveToProject = () => {
    if (!user || user.role !== 'admin' || !apartment || !result) return;
    updateState((s) => ({
      ...s,
      projects: s.projects.some((p) => p.apartmentId === apartment.id)
        ? s.projects.map((p) => p.apartmentId === apartment.id ? { ...p, rooftopArea: roofArea, usableArea, panelWattage, costPerKw, recommendedPanelCount: panels.length } : p)
        : [...s.projects, { apartmentId: apartment.id, rooftopArea: roofArea, usableArea, panelWattage, costPerKw, recommendedPanelCount: panels.length, status: 'planned', installedKw: 0, createdAt: new Date().toISOString() }],
    }));
    toast('Rooftop estimate saved to your solar project.');
  };

  const scale = Math.min(460 / Math.max(1, length + width), 220);
  const point = (x: number, y: number, z = 0) => ({ x: 300 + (x - y) * scale * 0.72, y: 140 + (x + y) * scale * 0.38 - z * scale * 0.75 });
  const poly = (coords: Array<{ x: number; y: number }>) => coords.map((p) => `${p.x},${p.y}`).join(' ');
  const roofCorners = [point(0, 0), point(length, 0), point(length, width), point(0, width)];
  const roofBottom = roofCorners.map((p) => ({ x: p.x, y: p.y + 24 }));

  return <div>
    <PageHeader title="Smart Rooftop Planner" subtitle="Configure a preliminary roof layout, test panel placement, and review estimated project potential." />
    <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
      Preliminary geometric model. It does not assess structure, orientation, wiring, or seasonal shade. Use a qualified site survey before installation.
    </div>

    <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
      <Card className="p-5">
        <h2 className="font-semibold text-stone-900">Roof configuration</h2>
        <p className="mt-1 text-sm text-stone-500">Enter approximate dimensions and mark rooftop obstructions.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <NumberInput label="Length" unit="m" value={length} min={2} max={150} onChange={changeRoofLength} />
          <NumberInput label="Width" unit="m" value={width} min={2} max={150} onChange={changeRoofWidth} />
        </div>
        <div className="mt-4">
          <p className="mb-2 text-sm font-medium text-stone-700">Rooftop reference image</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50">
              <Upload className="h-4 w-4" /> Upload photo
              <input className="sr-only" type="file" accept="image/*" onChange={handleImage} />
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50">
              <Camera className="h-4 w-4" /> Use camera
              <input className="sr-only" type="file" accept="image/*" capture="environment" onChange={handleImage} />
            </label>
          </div>
          {imageError && <p className="mt-2 text-xs text-red-600">{imageError}</p>}
          {imageUrl ? <img src={imageUrl} alt="Uploaded rooftop reference" className="mt-3 h-32 w-full rounded-lg border border-stone-200 object-cover" /> : <div className="mt-3 flex h-24 items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 text-xs text-stone-500"><ImagePlus className="h-4 w-4" /> Image is for reference only</div>}
          <p className="mt-1 text-[11px] text-stone-500">Photo stays in this browser session and does not determine dimensions.</p>
        </div>

        <div className="mt-5 border-t border-stone-100 pt-4">
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-stone-800">Obstacles</h3><div className="flex gap-1">
            <button onClick={() => addObstacle('Water tank')} className="rounded-md border border-stone-200 px-2 py-1 text-[11px] font-medium hover:bg-stone-50">Add tank</button>
            <button onClick={() => addObstacle('Staircase')} className="rounded-md border border-stone-200 px-2 py-1 text-[11px] font-medium hover:bg-stone-50">Add stairs</button>
          </div></div>
          {obstacles.length === 0 && <p className="mt-2 text-xs text-stone-500">No obstacles added.</p>}
          <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
            {obstacles.map((obstacle) => <div key={obstacle.id} className="rounded-lg border border-stone-200 p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-stone-700"><span>{obstacle.name}</span><button onClick={() => setObstacles((items) => items.filter((o) => o.id !== obstacle.id))} aria-label={`Remove ${obstacle.name}`} className="text-stone-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></div>
              <div className="grid grid-cols-3 gap-2">
                <SmallInput label="X" value={obstacle.x} onChange={(v) => updateObstacle(obstacle.id, 'x', v)} />
                <SmallInput label="Y" value={obstacle.y} onChange={(v) => updateObstacle(obstacle.id, 'y', v)} />
                <SmallInput label="Height" value={obstacle.height} onChange={(v) => updateObstacle(obstacle.id, 'height', v)} />
                <SmallInput label="Length" value={obstacle.length} onChange={(v) => updateObstacle(obstacle.id, 'length', v)} />
                <SmallInput label="Width" value={obstacle.width} onChange={(v) => updateObstacle(obstacle.id, 'width', v)} />
              </div>
            </div>)}
          </div>
        </div>

        <details className="mt-4 border-t border-stone-100 pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-stone-800">Panel and cost assumptions</summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <NumberInput label="Panel length" unit="m" value={panelLength} min={0.5} max={5} step={0.1} onChange={setPanelLength} />
            <NumberInput label="Panel width" unit="m" value={panelWidth} min={0.5} max={3} step={0.1} onChange={setPanelWidth} />
            <NumberInput label="Gap" unit="m" value={gap} min={0} max={1} step={0.05} onChange={setGap} />
            <NumberInput label="Panel rating" unit="W" value={panelWattage} min={100} max={1000} onChange={setPanelWattage} />
            <div className="col-span-2"><NumberInput label="Installed cost per kW" unit="INR" value={costPerKw} min={1} max={1000000} step={1000} onChange={setCostPerKw} /></div>
          </div>
        </details>
        {user?.role === 'admin' && apartment && <button onClick={saveToProject} disabled={!result} className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"><Save className="h-4 w-4" /> Save estimate to solar project</button>}
      </Card>

      <div className="space-y-5">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
            <div><h2 className="font-semibold text-stone-900">Rooftop model</h2><p className="text-xs text-stone-500">Drag controls to rotate and zoom the simplified view.</p></div>
            <div className="flex items-center gap-3 text-xs text-stone-600"><Move3D className="h-4 w-4 text-emerald-700" /><label className="flex items-center gap-2">Rotate <input aria-label="Rotate rooftop model" type="range" min="-25" max="25" value={rotation} onChange={(e) => setRotation(Number(e.target.value))} /></label><button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.7, z - 0.1))} className="rounded-md p-1 hover:bg-stone-100"><Minus className="h-4 w-4" /></button><span>{Math.round(zoom * 100)}%</span><button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))} className="rounded-md p-1 hover:bg-stone-100"><Plus className="h-4 w-4" /></button><button aria-label="Reset view" onClick={() => { setZoom(1); setRotation(0); }} className="rounded-md p-1 hover:bg-stone-100"><RotateCcw className="h-4 w-4" /></button></div>
          </div>
          <div className="flex min-h-[330px] items-center justify-center overflow-hidden bg-[#f5f7f4] px-2 py-6 sm:min-h-[430px]">
            <svg viewBox="0 0 600 380" role="img" aria-label={`Isometric rooftop model with ${panels.length} panels and ${obstacles.length} obstacles`} className="h-auto max-h-[440px] w-full max-w-[720px]" style={{ transform: `scale(${zoom}) rotate(${rotation}deg)`, transition: 'transform 120ms ease-out' }}>
              <ellipse cx="300" cy="300" rx={Math.min(220, (length + width) * scale * 0.62)} ry={Math.min(70, (length + width) * scale * 0.19)} fill="#dce4dc" />
              <polygon points={poly([roofCorners[1], roofCorners[2], roofBottom[2], roofBottom[1]])} fill="#b8c7bc" stroke="#89998e" strokeWidth="1" />
              <polygon points={poly([roofCorners[2], roofCorners[3], roofBottom[3], roofBottom[2]])} fill="#c7d2c9" stroke="#89998e" strokeWidth="1" />
              <polygon points={poly(roofCorners)} fill="#edf2ed" stroke="#617367" strokeWidth="2" />
              {panels.map((p, i) => <polygon key={i} points={poly([point(p.x, p.y, 0.08), point(p.x + p.length, p.y, 0.08), point(p.x + p.length, p.y + p.width, 0.08), point(p.x, p.y + p.width, 0.08)])} fill="#256b68" stroke="#d5ebe2" strokeWidth="0.7" />)}
              {obstacles.map((o) => {
                const top = [point(o.x, o.y, o.height), point(o.x + o.length, o.y, o.height), point(o.x + o.length, o.y + o.width, o.height), point(o.x, o.y + o.width, o.height)];
                const base = [point(o.x, o.y), point(o.x + o.length, o.y), point(o.x + o.length, o.y + o.width), point(o.x, o.y + o.width)];
                return <g key={o.id}><polygon points={poly([base[1], base[2], top[2], top[1]])} fill="#a89171" stroke="#806b50" /><polygon points={poly([base[2], base[3], top[3], top[2]])} fill="#b9a588" stroke="#806b50" /><polygon points={poly(top)} fill="#d1c3ac" stroke="#806b50" /><text x={top[0].x} y={top[0].y - 6} fontSize="7" fill="#514637">{o.name}</text></g>;
              })}
              <text x="300" y="355" textAnchor="middle" fontSize="12" fill="#607065">{num(length, 1)} m x {num(width, 1)} m roof</text>
            </svg>
          </div>
          <div className="flex flex-wrap gap-4 border-t border-stone-100 px-5 py-3 text-xs text-stone-600"><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-[#256b68]" /> Suggested panels</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-[#b9a588]" /> Obstacle exclusion zone</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-[#edf2ed] ring-1 ring-stone-400" /> Roof surface</span></div>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={<Move3D className="h-5 w-5" />} label="Total roof area" value={`${num(roofArea, 1)} m²`} />
          <StatCard icon={<ImagePlus className="h-5 w-5" />} label="Estimated usable area" value={`${num(usableArea, 1)} m²`} sub="After access allowance and obstacles" />
          <StatCard icon={<Plus className="h-5 w-5" />} label="Panels placed" value={num(panels.length)} sub={`${num(occupiedArea, 1)} m² panel footprint`} />
          <StatCard icon={<ChevronDown className="h-5 w-5" />} label="Installed capacity" value={result ? `${num(result.capacityKw, 1)} kW` : '0 kW'} sub={`${num(panelWattage)} W per panel`} />
        </div>
        <Card className="p-5">
          <h3 className="font-semibold text-stone-900">Estimated project outcomes</h3>
          {result ? <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Outcome label="Generation" value={`${kwh(result.annualGen)} / year`} /><Outcome label="Installation cost" value={inr(result.installCost, true)} /><Outcome label="Electricity savings" value={`${inr(result.annualSavings, true)} / year`} /><Outcome label="Simple payback" value={`${num(result.paybackYears, 1)} years`} /></div> : <p className="mt-2 text-sm text-stone-500">Adjust roof or panel inputs to fit at least one panel and view estimated outcomes.</p>}
          <p className="mt-4 border-t border-stone-100 pt-3 text-xs text-stone-500">Placement includes a 0.5 m roof edge clearance and a 0.8 m central access aisle. Generation and cost use the shared calculator assumptions. The layout checks rectangles only and is not an engineering design.</p>
        </Card>
      </div>
    </div>
  </div>;
}

function NumberInput({ label, unit, value, min, max, step = 1, onChange }: { label: string; unit: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void }) {
  return <label className="block text-xs font-medium text-stone-600">{label} <span className="text-stone-400">({unit})</span><input type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))} className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /></label>;
}

function SmallInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="block text-[10px] text-stone-500">{label}<input type="number" min={0} step="0.1" value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} className="mt-0.5 w-full rounded border border-stone-200 px-1.5 py-1 text-xs text-stone-800" /></label>;
}

function Outcome({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-stone-50 p-3"><p className="text-xs text-stone-500">{label}</p><p className="mt-1 text-sm font-bold text-stone-900">{value}</p></div>;
}
