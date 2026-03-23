import { useState, useEffect, useRef } from "react";

// ── Hex grid fire risk map (SVG-based) ──────────────────────────────────────
const HEX_COLS = 28;
const HEX_ROWS = 18;
const HEX_R = 18;
const HEX_W = HEX_R * 2;
const HEX_H = Math.sqrt(3) * HEX_R;

// Risk zones (col, row, intensity 0-1)
const riskZones = [
  { cx: 14, cy: 6, radius: 3.5, intensity: 1.0 },
  { cx: 16, cy: 10, radius: 4.0, intensity: 0.95 },
  { cx: 12, cy: 12, radius: 2.8, intensity: 0.85 },
  { cx: 10, cy: 8, radius: 2.0, intensity: 0.65 },
  { cx: 18, cy: 7, radius: 2.5, intensity: 0.55 },
];

function getRisk(col, row) {
  let max = 0;
  for (const z of riskZones) {
    const dist = Math.sqrt((col - z.cx) ** 2 + (row - z.cy) ** 2);
    if (dist < z.radius) {
      const r = (1 - dist / z.radius) * z.intensity;
      if (r > max) max = r;
    }
  }
  return max;
}

function riskColor(v) {
  if (v > 0.85) return "#8B0000";
  if (v > 0.65) return "#CC2200";
  if (v > 0.45) return "#FF6600";
  if (v > 0.25) return "#FFA500";
  if (v > 0.08) return "#CCCC00";
  return "#33AA33";
}

function hexPoints(cx, cy, r) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");
}

function HexMap() {
  const hexes = [];
  for (let row = 0; row < HEX_ROWS; row++) {
    for (let col = 0; col < HEX_COLS; col++) {
      const offset = col % 2 === 1 ? HEX_H / 2 : 0;
      const cx = col * HEX_W * 0.75 + HEX_R + 10;
      const cy = row * HEX_H + offset + HEX_H / 2 + 4;
      const risk = getRisk(col, row);

      // Clip to pseudo-island shape
      const fromCenter = Math.sqrt((col - 13) ** 2 / 16 + (row - 9) ** 2 / 9);
      if (fromCenter > 1.18) continue;

      hexes.push(
        <polygon
          key={`${col}-${row}`}
          points={hexPoints(cx, cy, HEX_R - 1.2)}
          fill={riskColor(risk)}
          fillOpacity={0.82}
          stroke="#111"
          strokeWidth={0.6}
        />
      );
    }
  }
  const svgW = HEX_COLS * HEX_W * 0.75 + HEX_R + 20;
  const svgH = HEX_ROWS * HEX_H + 10;
  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      width="100%"
      height="100%"
      style={{ display: "block" }}
    >
      {/* Satellite-style background gradient */}
      <defs>
        <radialGradient id="terrainGrad" cx="45%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#2d5a1b" />
          <stop offset="40%" stopColor="#1e4010" />
          <stop offset="70%" stopColor="#163a0c" />
          <stop offset="100%" stopColor="#3a7a55" />
        </radialGradient>
        <radialGradient id="waterGrad" cx="70%" cy="20%" r="50%">
          <stop offset="0%" stopColor="#1a4f6e" />
          <stop offset="100%" stopColor="#0d2f44" />
        </radialGradient>
      </defs>
      <rect width={svgW} height={svgH} fill="url(#waterGrad)" />
      <ellipse cx={svgW * 0.45} cy={svgH * 0.55} rx={svgW * 0.42} ry={svgH * 0.42} fill="url(#terrainGrad)" />
      {hexes}
      {/* Map labels */}
      <text x="48" y="68" fill="rgba(255,255,255,0.7)" fontSize="9" fontFamily="'DM Mono', monospace">Mangbox</text>
      <text x="30" y="260" fill="rgba(255,255,255,0.8)" fontSize="10" fontFamily="'DM Mono', monospace">Tenohun</text>
      <text x="55" y="320" fill="rgba(255,255,255,0.85)" fontSize="11" fontFamily="'DM Mono', monospace" fontWeight="600">Riau Peatland</text>
      <text x="55" y="334" fill="rgba(255,255,255,0.85)" fontSize="11" fontFamily="'DM Mono', monospace" fontWeight="600">Sumatra,</text>
      <text x="55" y="348" fill="rgba(255,255,255,0.85)" fontSize="11" fontFamily="'DM Mono', monospace" fontWeight="600">Reserve</text>
      <text x="88" y="406" fill="rgba(255,255,255,0.65)" fontSize="9" fontFamily="'DM Mono', monospace">Sakahnogg</text>
      <text x={svgW - 68} y={svgH - 8} fill="rgba(255,255,255,0.45)" fontSize="8" fontFamily="'DM Mono', monospace">Indonesia</text>
      {/* Mapbox badge */}
      <rect x="6" y={svgH - 22} width="70" height="16" rx="3" fill="rgba(0,0,0,0.55)" />
      <circle cx="18" cy={svgH - 14} r="5" fill="#fff" />
      <circle cx="18" cy={svgH - 14} r="3" fill="#e04a35" />
      <text x="27" y={svgH - 10} fill="white" fontSize="7.5" fontFamily="'DM Mono', monospace">mapbox</text>
    </svg>
  );
}

// ── Circular gauge ───────────────────────────────────────────────────────────
function RiskGauge({ value = 92 }) {
  const r = 54;
  const stroke = 10;
  const circ = 2 * Math.PI * r;
  const filled = (value / 100) * circ * 0.75; // 270° arc
  const gap = circ - filled;

  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <defs>
        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ff6b00" />
          <stop offset="100%" stopColor="#cc0000" />
        </linearGradient>
      </defs>
      {/* Track */}
      <circle
        cx="70" cy="70" r={r}
        fill="none"
        stroke="#2a2a2a"
        strokeWidth={stroke}
        strokeDasharray={`${circ * 0.75} ${circ * 0.25}`}
        strokeDashoffset={circ * 0.125}
        strokeLinecap="round"
        transform="rotate(135 70 70)"
      />
      {/* Fill */}
      <circle
        cx="70" cy="70" r={r}
        fill="none"
        stroke="url(#gaugeGrad)"
        strokeWidth={stroke}
        strokeDasharray={`${filled} ${circ - filled}`}
        strokeDashoffset={circ * 0.125}
        strokeLinecap="round"
        transform="rotate(135 70 70)"
        style={{ filter: "drop-shadow(0 0 6px #ff4400)" }}
      />
      <text x="70" y="64" textAnchor="middle" fill="#ff4400" fontSize="28" fontWeight="900" fontFamily="'DM Mono', monospace">
        {value}%
      </text>
      <text x="70" y="82" textAnchor="middle" fill="#888" fontSize="9" fontFamily="'DM Mono', monospace">RISK</text>
      <text x="70" y="94" textAnchor="middle" fill="#888" fontSize="9" fontFamily="'DM Mono', monospace">PROBABILITY</text>
    </svg>
  );
}

// ── Countdown ────────────────────────────────────────────────────────────────
function Countdown() {
  const [time, setTime] = useState({ h: 42, m: 15, s: 0 });

  useEffect(() => {
    const id = setInterval(() => {
      setTime((prev) => {
        let { h, m, s } = prev;
        if (s > 0) return { h, m, s: s - 1 };
        if (m > 0) return { h, m: m - 1, s: 59 };
        if (h > 0) return { h: h - 1, m: 59, s: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const fmt = (n) => String(n).padStart(2, "0");

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{
        fontSize: "clamp(28px, 3.5vw, 46px)",
        fontWeight: 900,
        color: "#ff4400",
        fontFamily: "'DM Mono', monospace",
        letterSpacing: "2px",
        textShadow: "0 0 20px rgba(255,68,0,0.5)",
      }}>
        {fmt(time.h)}:{fmt(time.m)}:{fmt(time.s)}
      </div>
      <div style={{ fontSize: "10px", color: "#888", letterSpacing: "2px", marginTop: "4px", fontFamily: "'DM Mono', monospace" }}>
        REMAINING TO IGNITION
      </div>
    </div>
  );
}

// ── Sparkline chart ──────────────────────────────────────────────────────────
function SparkChart({ label, data, criticalY = 104 }) {
  const W = 390, H = 100;
  const yMin = 40, yMax = 120;

  const scaleX = (i) => (i / (data.length - 1)) * (W - 40) + 8;
  const scaleY = (v) => H - 16 - ((v - yMin) / (yMax - yMin)) * (H - 28);

  const linePath = data
    .map((v, i) => `${i === 0 ? "M" : "L"} ${scaleX(i)} ${scaleY(v)}`)
    .join(" ");

  const areaPath =
    linePath +
    ` L ${scaleX(data.length - 1)} ${H - 16} L ${scaleX(0)} ${H - 16} Z`;

  const criticalPx = scaleY(criticalY);
  const xLabels = [1, 22, 33, 44, 55, 66, 77];

  return (
    <div style={{ marginBottom: "6px" }}>
      <div style={{ fontSize: "11px", color: "#bbb", marginBottom: "2px", fontFamily: "'DM Mono', monospace" }}>
        {label}
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id={`areaGrad-${label}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4a9eff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#4a9eff" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id={`lineGrad-${label}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4a9eff" />
            <stop offset="75%" stopColor="#4a9eff" />
            <stop offset="100%" stopColor="#ff3300" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[40, 60, 80, 104, 120].map((v) => (
          <line
            key={v}
            x1="8" y1={scaleY(v)} x2={W - 8} y2={scaleY(v)}
            stroke="#333" strokeWidth="0.5"
          />
        ))}
        {[40, 60, 80, 104, 120].map((v) => (
          <text key={v} x="4" y={scaleY(v) + 4} fontSize="7" fill="#555" fontFamily="'DM Mono', monospace" textAnchor="end">
            {v}%
          </text>
        ))}

        {/* Critical line */}
        <line x1="8" y1={criticalPx} x2={W - 8} y2={criticalPx}
          stroke="#ff4444" strokeWidth="1" strokeDasharray="4 3" />
        <text x={W - 6} y={criticalPx - 3} fontSize="7.5" fill="#ff4444"
          fontFamily="'DM Mono', monospace" textAnchor="end" fontWeight="700">
          {criticalY}% CRITICAL
        </text>

        {/* Area fill */}
        <path d={areaPath} fill={`url(#areaGrad-${label})`} />

        {/* Line */}
        <path d={linePath} fill="none" stroke={`url(#lineGrad-${label})`} strokeWidth="2" strokeLinecap="round" />

        {/* Dots */}
        {data.map((v, i) => (
          <circle key={i} cx={scaleX(i)} cy={scaleY(v)} r="3"
            fill={i === data.length - 1 ? "#ff3300" : "#4a9eff"}
            stroke="#1a1a2e" strokeWidth="1.5" />
        ))}

        {/* X labels */}
        {xLabels.map((lbl, i) => (
          <text key={lbl} x={scaleX(i)} y={H - 2} fontSize="7" fill="#555"
            textAnchor="middle" fontFamily="'DM Mono', monospace">
            {lbl}
          </text>
        ))}
        <text x={W / 2} y={H + 10} fontSize="7.5" fill="#555"
          textAnchor="middle" fontFamily="'DM Mono', monospace">
          Last 7 days
        </text>
      </svg>
    </div>
  );
}

// ── Alert rows ───────────────────────────────────────────────────────────────
const alerts = [
  {
    village: "Desa Suka Maju",
    message: "Reau Peatland Forest to local villages via integrated platforms",
    destination: "Desa Suka Maju",
    status: "Alert Sent",
    statusColor: "#44dd66",
    time: "18:12:38 AM",
  },
  {
    village: "Kampung Baru",
    message: "Desa Peatland Record to local villages via Kampung Baru",
    destination: "Kampung Baru",
    status: "Acknowledged",
    statusColor: "#44dd66",
    time: "18:11:26 AM",
  },
  {
    village: "Desa Teluk Meranti",
    message: "Desa Peatland Meranti to local villages via integrated platforms",
    destination: "Evacuation Advisory Issued",
    status: "Evacuation Advisory Issued",
    statusColor: "#ff4444",
    time: "18:11:19 AM",
  },
];

function WhatsAppIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="12" fill="#25D366" />
      <path d="M17.5 14.4c-.3-.15-1.7-.84-1.96-.94-.26-.1-.45-.15-.64.15-.19.3-.73.94-.9 1.13-.17.2-.33.22-.63.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.68-2.08-.17-.3-.02-.46.13-.6.13-.13.3-.34.45-.51.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.64-1.54-.88-2.11-.23-.55-.47-.48-.64-.49-.17-.01-.36-.01-.55-.01-.19 0-.5.07-.76.37-.26.3-1 1-1 2.44s1.02 2.83 1.17 3.03c.14.2 2.02 3.08 4.89 4.32.68.3 1.22.47 1.63.6.69.22 1.31.19 1.8.11.55-.08 1.7-.7 1.94-1.37.24-.67.24-1.25.17-1.37-.07-.12-.26-.19-.56-.34z" fill="white" />
    </svg>
  );
}

// ── Sidebar ──────────────────────────────────────────────────────────────────
const navItems = [
  { icon: "⊞", label: "Dashboard", active: true },
  { icon: "◎", label: "Monitor" },
  { icon: "👤", label: "Users" },
  { icon: "⏺", label: "History" },
  { icon: "⚙", label: "Settings" },
];

function Sidebar() {
  return (
    <div style={{
      width: "52px",
      background: "#0f0f0f",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      paddingTop: "12px",
      gap: "4px",
      borderRight: "1px solid #222",
      flexShrink: 0,
    }}>
      {navItems.map((item) => (
        <div key={item.label} style={{
          width: "38px", height: "38px",
          display: "flex", alignItems: "center", justifyContent: "center",
          borderRadius: "10px",
          background: item.active ? "#1e2a1e" : "transparent",
          color: item.active ? "#44cc66" : "#555",
          fontSize: "16px",
          cursor: "pointer",
          marginBottom: "4px",
          transition: "all 0.2s",
        }}>
          {item.icon}
        </div>
      ))}
      <div style={{ marginTop: "auto", marginBottom: "14px" }}>
        <div style={{
          width: "38px", height: "38px",
          display: "flex", alignItems: "center", justifyContent: "center",
          borderRadius: "10px",
          color: "#555",
          fontSize: "16px",
          cursor: "pointer",
        }}>⬆</div>
      </div>
    </div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────────────────────
const soil10Data = [112, 109, 106, 103, 98, 88, 72];
const soil30Data = [110, 108, 104, 101, 95, 80, 62];

export default function AiLayDashboard() {
  return (
    <div style={{
      background: "#0a0a0a",
      minHeight: "100vh",
      color: "#e0e0e0",
      fontFamily: "'DM Mono', 'Courier New', monospace",
      display: "flex",
      flexDirection: "column",
    }}>
      {/* Import DM Mono font */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0a0a; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
      `}</style>

      {/* Top bar */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "10px 20px",
        background: "#0f0f0f",
        borderBottom: "1px solid #1e1e1e",
        height: "48px",
        flexShrink: 0,
      }}>
        <div style={{ fontSize: "18px", fontWeight: 700, color: "#fff", letterSpacing: "1px" }}>
          AI-lalay
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: "7px",
            background: "#1a1a1a", border: "1px solid #333",
            borderRadius: "8px", padding: "5px 12px",
            fontSize: "12px", color: "#ccc", cursor: "pointer",
          }}>
            <span style={{ fontSize: "13px" }}>🖥</span> Dark Mode
          </div>
          <div style={{
            width: "32px", height: "32px", borderRadius: "8px",
            background: "#1a1a1a", border: "1px solid #333",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", position: "relative",
          }}>
            🔔
            <span style={{
              position: "absolute", top: "4px", right: "5px",
              width: "7px", height: "7px", borderRadius: "50%",
              background: "#ff4444", border: "1px solid #0f0f0f",
            }} />
          </div>
          <div style={{
            width: "32px", height: "32px", borderRadius: "8px",
            background: "#1a1a1a", border: "1px solid #333",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer",
          }}>👤</div>
        </div>
      </div>

      {/* Body */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <Sidebar />

        {/* Main content */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "10px", gap: "10px" }}>

          {/* Upper section: map + right panel */}
          <div style={{ display: "flex", gap: "10px", flex: "1 1 0", minHeight: 0 }}>

            {/* Map panel */}
            <div style={{
              flex: 1,
              background: "#111",
              borderRadius: "12px",
              border: "1px solid #222",
              overflow: "hidden",
              position: "relative",
              minWidth: 0,
            }}>
              {/* Map controls bar */}
              <div style={{
                position: "absolute", top: "10px", left: "10px", zIndex: 10,
                display: "flex", gap: "8px", alignItems: "center",
              }}>
                <div style={{
                  background: "#1a1a1a", border: "1px solid #333",
                  borderRadius: "8px", padding: "5px 12px",
                  fontSize: "12px", color: "#ccc", display: "flex", alignItems: "center", gap: "6px",
                  cursor: "pointer",
                }}>
                  🔥 Fire Risk <span style={{ color: "#555" }}>▾</span>
                </div>
              </div>
              <div style={{
                position: "absolute", top: "10px", right: "10px", zIndex: 10,
              }}>
                <div style={{
                  background: "rgba(20,20,20,0.85)", border: "1px solid #333",
                  borderRadius: "8px", padding: "5px 14px",
                  fontSize: "11px", color: "#ccc", cursor: "pointer",
                  backdropFilter: "blur(4px)",
                }}>
                  Topographic View
                </div>
              </div>
              {/* Zoom buttons */}
              <div style={{
                position: "absolute", right: "10px", top: "50px", zIndex: 10,
                display: "flex", flexDirection: "column", gap: "2px",
              }}>
                {["+", "−"].map((btn) => (
                  <div key={btn} style={{
                    width: "26px", height: "26px",
                    background: "rgba(20,20,20,0.9)", border: "1px solid #333",
                    borderRadius: "6px", display: "flex",
                    alignItems: "center", justifyContent: "center",
                    fontSize: "16px", color: "#aaa", cursor: "pointer",
                  }}>
                    {btn}
                  </div>
                ))}
              </div>

              {/* Hex map */}
              <div style={{ width: "100%", height: "100%" }}>
                <HexMap />
              </div>
            </div>

            {/* Right panel */}
            <div style={{
              width: "300px", flexShrink: 0,
              display: "flex", flexDirection: "column", gap: "10px",
            }}>

              {/* Risk + Countdown */}
              <div style={{
                background: "#111", borderRadius: "12px",
                border: "1px solid #222", padding: "14px 16px",
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: "10px",
              }}>
                <RiskGauge value={92} />
                <Countdown />
              </div>

              {/* Node Analysis */}
              <div style={{
                background: "#111", borderRadius: "12px",
                border: "1px solid #222", padding: "12px 14px",
                flex: 1, overflow: "hidden",
              }}>
                <div style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  marginBottom: "10px",
                }}>
                  <div style={{ fontSize: "13px", fontWeight: 600, color: "#ddd" }}>Node Analysis</div>
                  <div style={{ color: "#555", cursor: "pointer", fontSize: "16px" }}>⋯</div>
                </div>

                <SparkChart
                  label="10cm Soil Moisture (%)"
                  data={soil10Data}
                  criticalY={104}
                />
                <div style={{ borderTop: "1px solid #1e1e1e", margin: "10px 0" }} />
                <SparkChart
                  label="30cm Soil Moisture (%)"
                  data={soil30Data}
                  criticalY={104}
                />
              </div>
            </div>
          </div>

          {/* Community Alert Status */}
          <div style={{
            background: "#111", borderRadius: "12px",
            border: "1px solid #222", padding: "12px 16px",
            flexShrink: 0,
          }}>
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              marginBottom: "10px",
            }}>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#ddd" }}>
                Community Alert Status
              </div>
              <div style={{ color: "#555", cursor: "pointer", fontSize: "16px" }}>⋯</div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
              {/* Header row */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "180px 1fr 200px 180px 130px",
                padding: "4px 8px",
                fontSize: "10px", color: "#555",
                borderBottom: "1px solid #1a1a1a",
                letterSpacing: "0.5px",
              }}>
                <span>VILLAGE</span>
                <span>MESSAGE</span>
                <span>DESTINATION</span>
                <span>STATUS</span>
                <span style={{ textAlign: "right" }}>TIME</span>
              </div>

              {alerts.map((alert, i) => (
                <div key={i} style={{
                  display: "grid",
                  gridTemplateColumns: "180px 1fr 200px 180px 130px",
                  padding: "9px 8px",
                  fontSize: "11.5px",
                  borderBottom: i < alerts.length - 1 ? "1px solid #181818" : "none",
                  alignItems: "center",
                  transition: "background 0.15s",
                }}
                  onMouseEnter={e => e.currentTarget.style.background = "#161616"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  {/* Village */}
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <WhatsAppIcon />
                    <span style={{ color: "#4a9eff", fontSize: "11.5px" }}>{alert.village}</span>
                  </div>

                  {/* Message */}
                  <span style={{ color: "#aaa", fontSize: "11px", paddingRight: "12px" }}>{alert.message}</span>

                  {/* Destination */}
                  <span style={{ color: "#ccc", fontSize: "11px" }}>{alert.destination}</span>

                  {/* Status */}
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{
                      width: "7px", height: "7px", borderRadius: "50%",
                      background: alert.statusColor, display: "inline-block",
                      boxShadow: `0 0 5px ${alert.statusColor}`,
                    }} />
                    <span style={{ color: alert.statusColor, fontSize: "11px" }}>{alert.status}</span>
                  </div>

                  {/* Time */}
                  <span style={{ color: "#666", fontSize: "11px", textAlign: "right" }}>{alert.time}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
