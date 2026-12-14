import { Gfx, PENCIL, type Ctx, type Env } from "./core";
import { Film } from "./film";

// Aisle hero banner (1200x600), drawn in code after the anidoodle still workflow.
// Idea in one sentence: a phone scans the barcode on a shelf product, and the receipt
// it prints is a stock you can own. Flat vector, one light (upper left), brand palette
// lifted from the app itself: deep aisle green #0B1F14, signal green #12B76A, receipt cream.
const BG = "#0B1F14";
const GREEN = "#12B76A";
const CREAM = "#F5F5F0";
const INK = "#12261A";
const MUTED = "#9FB4A6";
const BOLD = '"Space Grotesk"';

type C = CanvasRenderingContext2D;
const rr = (c: C, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
const bars = (c: C, x: number, y: number, hs: number[], w: number, gap: number, color: string) => {
  c.fillStyle = color;
  hs.forEach((h, i) => c.fillRect(x + i * (w + gap), y - h, w, h));
};
// the app's own mark: barcode bars ascending, the last one green
const LOGO_BARS: Array<[number, number]> = [
  [213, 857], [291, 817], [342, 776], [429, 735], [480, 694], [549, 653], [599, 612], [696, 571], [747, 530],
];

export const drawAisleHero = (ctx: Ctx, _frame: number, env: Env) => {
  const g = new Gfx(ctx, env, 0, PENCIL);
  ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const c = ctx as unknown as C;

  // ground: the aisle at night, lit from upper left
  c.fillStyle = BG;
  c.fillRect(0, 0, env.W, env.H);
  c.save();
  c.globalAlpha = 0.1;
  c.fillStyle = CREAM;
  for (let i = 0; i < 4; i++) c.fillRect(0, 150 + i * 118, env.W, 2); // shelf rules
  c.restore();

  // ---- left: the phone, scanning a can -----------------------------------------
  c.save();
  c.translate(258, 312);
  c.rotate(-0.045);
  // cast shadow, away from the light
  c.save();
  c.globalAlpha = 0.35;
  c.fillStyle = "#000000";
  rr(c, -104, -218, 228, 440, 34);
  c.fill();
  c.restore();
  // body + screen
  rr(c, -118, -232, 228, 440, 34);
  c.fillStyle = "#07150D";
  c.fill();
  c.strokeStyle = CREAM;
  c.lineWidth = 5;
  c.stroke();
  rr(c, -100, -214, 192, 404, 24);
  c.fillStyle = "#0E2A1B";
  c.fill();
  // viewfinder corners
  c.strokeStyle = GREEN;
  c.lineWidth = 7;
  c.lineCap = "round";
  const corner = (x: number, y: number, dx: number, dy: number) => {
    c.beginPath();
    c.moveTo(x + dx * 34, y);
    c.lineTo(x, y);
    c.lineTo(x, y + dy * 34);
    c.stroke();
  };
  corner(-72, -120, 1, 1);
  corner(64, -120, -1, 1);
  corner(-72, 44, 1, -1);
  corner(64, 44, -1, -1);
  // the barcode being read
  bars(c, -58, 6, [52, 84, 44, 96, 60, 78, 92, 50, 70], 7, 7, CREAM);
  c.fillStyle = GREEN;
  c.fillRect(-72, -34, 136, 5); // scan line
  c.fillStyle = MUTED;
  c.font = `500 15px ${BOLD}`;
  c.textAlign = "left";
  c.fillText("EAN 5449 000000 996", -86, 92);
  c.fillStyle = CREAM;
  c.font = `700 17px ${BOLD}`;
  c.fillText("Coca-Cola 330 ml", -86, 132);
  c.fillStyle = GREEN;
  c.font = `600 15px ${BOLD}`;
  c.fillText("MAKER FOUND", -86, 160);
  c.restore();

  // the can on the shelf, right of the phone
  c.save();
  c.translate(392, 392);
  c.rotate(0.03);
  c.save();
  c.globalAlpha = 0.35;
  c.fillStyle = "#000000";
  rr(c, -42, -118, 96, 232, 10);
  c.fill();
  c.restore();
  rr(c, -52, -128, 96, 232, 10);
  c.fillStyle = "#C0392B";
  c.fill();
  c.fillStyle = "#A93226";
  c.fillRect(-52, 44, 96, 60);
  c.fillStyle = CREAM;
  c.beginPath(); // the wave label: a ribbon across the can
  c.moveTo(-52, -52);
  c.bezierCurveTo(-18, -78, 18, -18, 44, -44);
  c.lineTo(44, -16);
  c.bezierCurveTo(18, 10, -18, -50, -52, -24);
  c.closePath();
  c.fill();
  c.font = `700 15px ${BOLD}`;
  c.textAlign = "center";
  c.fillText("cola", -4, 32);
  bars(c, -34, 92, [20, 30, 16, 26, 18], 4, 4, CREAM);
  c.restore();

  // arrow: scan -> stock
  c.strokeStyle = GREEN;
  c.lineWidth = 6;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(446, 268);
  c.quadraticCurveTo(512, 292, 552, 322);
  c.stroke();
  c.beginPath();
  c.moveTo(552, 322);
  c.lineTo(532, 318);
  c.moveTo(552, 322);
  c.lineTo(546, 302);
  c.stroke();

  // ---- right: headline + the receipt card --------------------------------------
  c.textAlign = "left";

  c.fillStyle = CREAM;
  c.font = `700 104px ${BOLD}`;
  c.fillText("Aisle", 562, 196);
  c.font = `600 37px ${BOLD}`;
  c.fillText("Scan what you buy.", 566, 258);
  c.fillStyle = GREEN;
  c.fillText("Own who makes it.", 566, 306);

  // receipt card with zigzag foot
  const rx = 566, ry = 340, rw = 520, rh = 176;
  c.save();
  c.globalAlpha = 0.32;
  c.fillStyle = "#000000";
  rr(c, rx + 8, ry + 10, rw, rh, 10);
  c.fill();
  c.restore();
  c.beginPath();
  c.moveTo(rx, ry);
  c.lineTo(rx + rw, ry);
  c.lineTo(rx + rw, ry + rh);
  const teeth = 20;
  for (let i = 0; i < teeth; i++) {
    const x1 = rx + rw - ((i + 0.5) * rw) / teeth;
    const x0 = rx + rw - (i * rw) / teeth;
    c.lineTo(x1, ry + rh + 10);
    c.lineTo(x0, ry + rh);
  }
  c.closePath();
  c.fillStyle = "#FBFBF6";
  c.fill();
  c.fillStyle = INK;
  c.font = `700 30px ${BOLD}`;
  c.fillText("KO", rx + 26, ry + 48);
  c.font = `500 21px ${BOLD}`;
  c.fillStyle = "#4A5D52";
  c.fillText("The Coca-Cola Co. · tokenized stock", rx + 96, ry + 46);
  c.fillStyle = INK;
  c.font = `700 44px ${BOLD}`;
  c.fillText("$72.40", rx + 26, ry + 108);
  c.fillStyle = GREEN;
  c.font = `700 26px ${BOLD}`;
  c.fillText("+1.24%  24h", rx + 232, ry + 104);
  // ascending bars motif + buy pill
  bars(c, rx + 26, ry + 156, [12, 20, 15, 26, 21, 32], 10, 8, GREEN);
  rr(c, rx + rw - 158, ry + 112, 132, 40, 20);
  c.fillStyle = GREEN;
  c.fill();
  c.fillStyle = "#FFFFFF";
  c.font = `700 20px ${BOLD}`;
  c.textAlign = "center";
  c.fillText("BUY $5", rx + rw - 92, ry + 139);
  c.textAlign = "left";

  c.fillStyle = MUTED;
  c.font = `500 20px ${BOLD}`;
  c.fillText("Tokenized stocks on Solana · Data by CoinGecko", 566, 576);

  void g;
};

export const aisleHero: Film = {
  meta: { title: "Aisle hero banner", W: 1200, H: 600, fps: 30, bpm: 60, durationFrames: 1 },
  assets: { images: {} },
  shots: [{ id: "aisleHero", start: 0, end: 1, draw: drawAisleHero }],
};
