import { motion } from 'framer-motion';
import {
  Cpu,
  Download,
  FileJson,
  Layers,
  MapPin,
  ShieldCheck,
  Upload,
} from 'lucide-react';

const WORKFLOW_STEPS = [
  {
    num: '01',
    icon: Upload,
    title: '2D Blueprint Input',
    desc: 'Upload any flat PNG/JPG/WEBP floorplan image or pick one of 3 strictly fictional sample layouts.',
    tag: 'IMAGE / SAMPLE',
  },
  {
    num: '02',
    icon: FileJson,
    title: 'Gemini Vision JSON',
    desc: 'Extracts walls, rooms, corridors, exits, stairs, and restrooms into one clean normalized 0..1000 schema.',
    tag: 'SHARED CONTRACT',
  },
  {
    num: '03',
    icon: Layers,
    title: 'Dual Live Renderers',
    desc: 'Three.js extrudes a rotatable 3D explorer while HTML5 Canvas powers high-contrast audio & haptic exploration.',
    tag: '3D + TACTILE',
  },
  {
    num: '04',
    icon: Download,
    title: 'Route & Braille SVG',
    desc: 'Shortest-path routing generates landmark speech cues plus a 1-click raised-line Braille SVG for embossing.',
    tag: 'ACCESSIBILITY',
  },
];

export default function WorkflowSection({ dark = false }) {
  return (
    <>
      <section
        className={`border-t py-14 ${
          dark ? 'border-[#38BDF8]/35 bg-[#0B1120]' : 'border-[#141B2D] bg-[#FFFFFF]/70'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <div
                className={`text-[11px] font-mono font-bold uppercase tracking-widest mb-1 ${
                  dark ? 'text-[#E5F34A]' : 'text-[#2563EB]'
                }`}
              >
                System Architecture
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
                How TactileGrid Works Under the Hood
              </h2>
            </div>
            <div className={`text-xs font-mono ${dark ? 'text-[#94A3B8]' : 'text-[#475569]'}`}>
              React · Vite · Tailwind · Three.js · Web Audio/Speech · Gemini Vision
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: i * 0.06 }}
                  className={`p-5 border flex flex-col justify-between ${
                    dark
                      ? 'bg-[#0F172A] border-[#38BDF8]/45'
                      : 'arch-card arch-card-interactive'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span
                        className={`font-mono font-bold text-xs px-2 py-0.5 border ${
                          dark
                            ? 'bg-[#E5F34A] text-[#070B14] border-[#E5F34A]'
                            : 'bg-[#141B2D] text-[#E5F34A] border-[#141B2D]'
                        }`}
                      >
                        {step.num}
                      </span>
                      <Icon className={`w-5 h-5 ${dark ? 'text-[#38BDF8]' : 'text-[#2563EB]'}`} />
                    </div>
                    <h3 className="font-display font-bold text-lg mb-1.5">{step.title}</h3>
                    <p
                      className={`text-xs leading-relaxed ${
                        dark ? 'text-[#CBD5E1]' : 'text-[#475569]'
                      }`}
                    >
                      {step.desc}
                    </p>
                  </div>
                  <div
                    className={`mt-4 pt-2.5 border-t text-[10px] font-mono uppercase tracking-wider ${
                      dark
                        ? 'border-[#38BDF8]/30 text-[#38BDF8]'
                        : 'border-[#141B2D]/15 text-[#475569]'
                    }`}
                  >
                    {step.tag}
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div
            className={`mt-6 p-4 border flex flex-wrap items-center justify-between gap-3 text-xs ${
              dark
                ? 'bg-[#070B14] border-[#E5F34A]/50 text-[#CBD5E1]'
                : 'bg-[#F5F2EB] border-[#141B2D] text-[#141B2D]'
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`w-4 h-4 shrink-0 ${dark ? 'text-[#E5F34A]' : 'text-[#10B981]'}`}
              />
              <span>
                <strong>Responsible AI:</strong> Strictly fictional sample data · Zero exposed API
                keys (uses blank <code className="font-mono">.env.example</code>) · Transparent local
                fallback parser when no Vision key is set.
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] opacity-75">
              <Cpu className="w-3.5 h-3.5" /> Built with Google Antigravity &amp; Gemini
            </span>
          </div>
        </div>
      </section>

      <footer
        className={`border-t py-6 px-4 sm:px-6 ${
          dark
            ? 'bg-[#070B14] border-[#38BDF8]/35 text-[#94A3B8]'
            : 'bg-[#141B2D] border-[#141B2D] text-[#CBD5E1]'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#E5F34A]" />
            <span className="text-white font-bold">TactileGrid</span>
            <span>· Team Santa Claude</span>
          </div>
          <div>3D Explorer + Tactile &amp; Voice Mode + Raised-Line Braille SVG</div>
        </div>
      </footer>
    </>
  );
}