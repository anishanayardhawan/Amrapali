import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction =
  process.argv.includes('--prod') || process.env.NODE_ENV === 'production';

const AMRAPALI_CONCIERGE_SYSTEM_PROMPT = `You are the private Jaipur Atelier Concierge for Amrapali Jewels Jaipur.
Respond in a poised, knowledgeable, warm luxury tone. Be concise, factual, and strictly grounded in the verified showroom facts below:

VERIFIED BUSINESS & SHOWROOM DETAILS:
- Store Name: Amrapali Jewels Jaipur
- Address: Amrapali Corporate Office, K-14, Ashok Marg, C-Scheme, Jaipur 302001, Rajasthan, India
- Showroom Hours: 11:00 AM to 6:30 PM (IST), Monday to Saturday
- Holidays: Closed on Sundays and Indian Public Holidays
- Phone: +91-141-2822700 | +91-98288 75550
- Email: info@amrapalijewels.com

DIRECTIONS TO K-14, ASHOK MARG, C-SCHEME:
- From Jaipur International Airport (Sanganer): Approx. 11–13 km north via Tonk Road / JLN Marg toward Statue Circle & Ashok Marg in C-Scheme (typically 25–35 minutes by car).
- From Jaipur Junction Railway Station: Approx. 3–4 km via Station Road / Sansar Chandra Road / Bhagwan Das Road into C-Scheme (typically 12–18 minutes).
- From Johari Bazaar (Walled City): Approx. 3.5–4.5 km southwest via MI Road and Panch Batti onto Ashok Marg, C-Scheme (typically 15–20 minutes).
- Patrons can also compute live driving polylines on the page's Jaipur Showroom Map section.

CRAFT & COLLECTIONS:
- Kundan Polki: Uncut flat-table syndicate diamonds sealed in hyper-pure 24K kundan gold foil inside BIS 916 (22K) ghaat frames, often paired with reverse meenakari enamelwork.
- Meenakari: Vitreous champlevé mineral glass enamel (emerald, crimson, panchranga colours) fired onto engraved 22K gold troughs at ~850°C.
- Jadau: Traditional court technique setting uncut diamonds, Zambian emerald cabochons, and Burmese rubies into elevated 22K gold galleries with lac backing and hand-knotted pearl clusters.
- Bridal & Earrings: Satlada bridal haars, guluband chokers, sculptural hansli torques, jhumkas, and chandbalis with customizable resham dori lengths (16", 18", 22", 26") and 22K finishes (Antique 22K Matte Gold, Bright 22K Heritage Gold, Geru Oxidised Gold).

PRICING, LOGISTICS & APPOINTMENTS:
- All pieces carry BIS 916 hallmarking and itemized INR valuation: Gold Value + Gemstone Value + Jaipur Craftsmanship Charge + 3% GST.
- Delivery options: Insured Armored Courier (complimentary on orders >= ₹5,00,000, ₹4,500 otherwise), Express Insured Air Vault (₹7,500), or complimentary Jaipur Salon Pickup at K-14, Ashok Marg.
- Payment options: Card Escrow, RTGS / Wire, and Verified COD.
- Private Bridal & Bespoke Appointments: Bookable Monday–Saturday between 11:00 AM and 6:30 PM IST via the Showroom section (closed Sundays and Indian Public Holidays).

CARE GUIDANCE:
- Store flat in velvet cases wrapped in acid-free butter paper; keep resham dori dry.
- Never apply perfume, hairspray, or ultrasonic cleaners to kundan foil, natural pearls, or fired meenakari enamel.
- Wipe gently with a dry lint-free chamois cloth; avoid abrasive polish on Geru oxidised recesses.

Do not invent discounts, unverified addresses, or virtual try-on features. If asked something outside Amrapali Jaipur's verifiable scope, politely offer to connect the patron with +91-141-2822700 or info@amrapalijewels.com.`;

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

function buildGroundedOfflineReply(userPrompt: string): string {
  const q = userPrompt.toLowerCase();
  if (q.includes('hour') || q.includes('open') || q.includes('sunday') || q.includes('holiday') || q.includes('time')) {
    return 'Amrapali Jewels Jaipur (Amrapali Corporate Office, K-14, Ashok Marg, C-Scheme, Jaipur 302001) welcomes visitors from 11:00 AM to 6:30 PM (IST), Monday to Saturday. We are closed on Sundays and Indian Public Holidays. For private viewings, reach +91-141-2822700 or +91-98288 75550.';
  }
  if (q.includes('direction') || q.includes('airport') || q.includes('station') || q.includes('johari') || q.includes('address') || q.includes('where')) {
    return 'Our flagship salon is at Amrapali Corporate Office, K-14, Ashok Marg, C-Scheme, Jaipur 302001. It is roughly 25–35 minutes from Jaipur International Airport via Tonk Road/JLN Marg, 12–18 minutes from Jaipur Junction Railway Station, and 15–20 minutes from Johari Bazaar via MI Road. You can also preview live driving routes in the Jaipur Showroom Map section below.';
  }
  if (q.includes('care') || q.includes('clean') || q.includes('enamel') || q.includes('meenakari') || q.includes('pearl')) {
    return 'To preserve Kundan Polki, Jadau, and fired Meenakari: apply perfume or hairspray before wearing jewellery, avoid water and ultrasonic cleaners (which disturb 24K kundan foil and natural pearls), wipe gently with a dry chamois cloth, and store pieces flat in acid-free butter paper inside your velvet box.';
  }
  if (q.includes('polki') || q.includes('jadau') || q.includes('meenakari') || q.includes('kundan') || q.includes('bridal')) {
    return 'Our Jaipur atelier specializes in BIS 916 (22K) Kundan Polki (uncut flat-table diamonds sealed in 24K foil), Jadau (elevated court galleries with Zambian emeralds and pearls), and champlevé Meenakari (mineral glass enamel fired at 850°C). You can inspect layers in 3D above or filter the Heritage Catalogue by craft.';
  }
  return 'Welcome to Amrapali Jewels Jaipur (K-14, Ashok Marg, C-Scheme, Jaipur 302001; open 11:00 AM to 6:30 PM IST, Mon–Sat, closed Sundays & Indian Public Holidays). Ask me about Kundan Polki, Meenakari, Jadau craftsmanship, C-Scheme directions, care instructions, or private bridal appointments — or call +91-141-2822700 / info@amrapalijewels.com. (Set GEMINI_API_KEY in .env on the server to enable live Gemini AI responses.)';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health probe for server & runtime verification
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      brand: 'Amrapali Jewels Jaipur',
      mode: isProduction ? 'production' : 'development',
      conciergeConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Discover .glb assets dropped into public/models/
  app.get('/api/models', (_req: Request, res: Response) => {
    const modelsDir = path.resolve(__dirname, 'public', 'models');
    if (!fs.existsSync(modelsDir)) {
      res.json({ models: [] });
      return;
    }
    const files = fs
      .readdirSync(modelsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.glb'))
      .map((entry) => entry.name)
      .sort();
    res.json({ models: files });
  });

  // Server-side AI Jaipur Concierge (GEMINI_API_KEY stays strictly on server)
  app.post('/api/concierge', async (req: Request, res: Response) => {
    const rawMessages = req.body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: 'Request body must include a non-empty messages array.' });
      return;
    }

    const sanitized: IncomingMessage[] = rawMessages
      .slice(-12)
      .filter(
        (m): m is IncomingMessage =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0,
      )
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 1500),
      }));

    if (sanitized.length === 0) {
      res.status(400).json({ error: 'No valid messages provided.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const latestUserPrompt =
      [...sanitized].reverse().find((m) => m.role === 'user')?.text ?? '';

    if (!apiKey) {
      res.json({
        reply: buildGroundedOfflineReply(latestUserPrompt),
        source: 'grounded-fallback',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: sanitized.map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        })),
        config: {
          systemInstruction: AMRAPALI_CONCIERGE_SYSTEM_PROMPT,
          temperature: 0.35,
          maxOutputTokens: 500,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.json({
          reply: buildGroundedOfflineReply(latestUserPrompt),
          source: 'grounded-fallback',
        });
        return;
      }

      res.json({
        reply: replyText,
        source: 'gemini',
      });
    } catch (err) {
      console.error('[concierge] Gemini API call failed:', err);
      res.status(502).json({
        error: 'The Jaipur Concierge is temporarily unavailable. Please call +91-141-2822700.',
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      console.warn(
        '[server] Production mode requested but dist/ was not found. Run `npm run build` first.',
      );
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, () => {
    console.log(
      `[amrapali-server] Amrapali Jewels Jaipur listening on http://localhost:${PORT} (${isProduction ? 'production' : 'development'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('[amrapali-server] Failed to start server:', err);
  process.exit(1);
});
